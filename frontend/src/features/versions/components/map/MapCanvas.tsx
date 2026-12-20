'use client';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import cytoscape from 'cytoscape';
import dagre from 'cytoscape-dagre';
import fcose from 'cytoscape-fcose';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { messages } from '@/shared/messages';
import {
  integrationLabel,
  systemDegree,
  type GraphEdge,
  type GraphNode,
  type MapIndex,
  type MapLayout,
  type MapViewKind,
} from '../../lib/map-graph';
import { MAP_EDGE_P2P, MAP_EDGE_VIA, MAP_WARN, buildLayoutOptions, buildMapStylesheet } from '../../lib/map-style';

// Loaded through next/dynamic with ssr:false, so registering the layout
// extensions at module level is safe here.
cytoscape.use(dagre);
cytoscape.use(fcose);

export interface MapSelection {
  kind: 'system' | 'integration';
  id: string;
}

interface MapCanvasProps {
  index: MapIndex;
  nodes: GraphNode[];
  edges: GraphEdge[];
  view: MapViewKind;
  layout: MapLayout;
  labels: boolean;
  hiddenSystems: ReadonlySet<string>;
  hiddenIntegrations: ReadonlySet<string>;
  search: string;
  selected: MapSelection | null;
  onSelect: (selection: MapSelection | null) => void;
  // Counters bumped by the toolbar; each change triggers the action once.
  relayoutToken: number;
  fitToken: number;
  pngToken: number;
  pngFileName: string;
}

interface Tooltip {
  x: number;
  y: number;
  content: ReactNode;
}

const enums = messages.versions.enums;
const details = messages.versions.map.details;

export function MapCanvas({
  index,
  nodes,
  edges,
  view,
  layout,
  labels,
  hiddenSystems,
  hiddenIntegrations,
  search,
  selected,
  onSelect,
  relayoutToken,
  fitToken,
  pngToken,
  pngFileName,
}: MapCanvasProps) {
  const theme = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const layoutFresh = useRef(true);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);

  // Latest props for the event handlers bound once at mount; refreshed in
  // an effect because refs must not be written during render.
  const latest = useRef({ index, onSelect });
  useEffect(() => {
    latest.current = { index, onSelect };
  });

  const stylesheet = useMemo(() => {
    const canvas = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    const measure = (text: string, font: string) => {
      if (!canvas) return text.length * 7;
      canvas.font = font;
      return Math.ceil(canvas.measureText(text).width);
    };
    return buildMapStylesheet(
      {
        surface: theme.palette.background.paper,
        // A solid colour: cytoscape paints rgba() with alpha as black.
        surface2: theme.palette.grey[100],
        ink: theme.palette.text.primary,
        ink2: theme.palette.text.secondary,
        via: MAP_EDGE_VIA,
        p2p: MAP_EDGE_P2P,
        accent: theme.palette.primary.main,
        warn: MAP_WARN,
        font: theme.typography.fontFamily ?? 'sans-serif',
      },
      measure,
    );
  }, [theme]);

  // ----- mount -----
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cy = cytoscape({
      container,
      elements: [],
      style: stylesheet,
      minZoom: 0.2,
      maxZoom: 3,
      boxSelectionEnabled: false,
    });
    cyRef.current = cy;
    // A new instance has every node at (0,0): the first layout must
    // randomise. Set here, not at ref creation, because React's dev
    // double-mount would otherwise reuse the flag from the first instance.
    layoutFresh.current = true;

    const position = (event: cytoscape.EventObject) => {
      const p = event.renderedPosition ?? event.position;
      return { x: p.x + 14, y: p.y + 14 };
    };
    cy.on('tap', 'node', (event) => {
      latest.current.onSelect({ kind: 'system', id: (event.target as cytoscape.NodeSingular).id() });
    });
    cy.on('tap', 'edge', (event) => {
      latest.current.onSelect({
        kind: 'integration',
        id: String((event.target as cytoscape.EdgeSingular).data('integration')),
      });
    });
    cy.on('tap', (event) => {
      if (event.target === cy) latest.current.onSelect(null);
    });
    cy.on('mouseover', 'node', (event) => {
      const system = latest.current.index.systems[(event.target as cytoscape.NodeSingular).id()];
      if (system) setTooltip({ ...position(event), content: nodeTip(latest.current.index, system.id) });
    });
    cy.on('mouseover', 'edge', (event) => {
      const id = String((event.target as cytoscape.EdgeSingular).data('integration'));
      if (latest.current.index.integrationById[id]) {
        setTooltip({ ...position(event), content: edgeTip(latest.current.index, id) });
      }
    });
    cy.on('mousemove', 'node, edge', (event) => {
      setTooltip((current) => (current ? { ...current, ...position(event) } : current));
    });
    cy.on('mouseout', 'node, edge', () => setTooltip(null));
    cy.on('drag', 'node', () => setTooltip(null));

    const observer = new ResizeObserver(() => cy.resize());
    observer.observe(container);
    return () => {
      observer.disconnect();
      cy.destroy();
      cyRef.current = null;
    };
    // The stylesheet is applied by its own effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    cyRef.current?.style(stylesheet);
  }, [stylesheet]);

  // ----- elements -----
  // Nodes are updated in place so a colour change (owners view) or an
  // edited label does not throw away the positions the user arranged.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.batch(() => {
      const keep = new Set(nodes.map((n) => n.data.id));
      cy.nodes().forEach((n) => {
        if (!keep.has(n.id())) n.remove();
      });
      for (const node of nodes) {
        const existing = cy.getElementById(node.data.id);
        if (existing.length > 0) {
          existing.data(node.data);
          existing.classes(node.classes);
        } else {
          cy.add({ group: 'nodes', data: node.data, classes: node.classes });
        }
      }
      cy.edges().remove();
      cy.add(edges.map((e) => ({ group: 'edges' as const, data: e.data, classes: e.classes })));
    });
  }, [nodes, edges]);

  // ----- visibility -----
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.batch(() => {
      cy.nodes().forEach((n) => {
        n.toggleClass('hidden', hiddenSystems.has(n.id()));
      });
      cy.edges().forEach((e) => {
        e.toggleClass('hidden', hiddenIntegrations.has(String(e.data('integration'))));
      });
      cy.edges().removeClass('hub-emph');
      if (view === 'hub') cy.edges('.p2p').addClass('hub-emph');
    });
  }, [hiddenSystems, hiddenIntegrations, view, nodes, edges]);

  useEffect(() => {
    cyRef.current?.edges().toggleClass('labeled', labels);
  }, [labels, edges]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    const q = search.trim().toLowerCase();
    cy.batch(() => {
      cy.nodes().forEach((n) => {
        const system = index.systems[n.id()];
        n.toggleClass('match', q !== '' && !!system && system.name.toLowerCase().includes(q));
      });
    });
  }, [search, index, nodes]);

  // ----- layout -----
  // Re-run when the structure changes (node set, routing mode, view,
  // algorithm); the toolbar's Rearrange button also randomises.
  const nodesKey = nodes.map((n) => n.data.id).join(',');
  const structureKey = `${nodesKey}|${edges.length > 0 && edges[0]!.data.id}|${view}|${layout}`;
  const lastRelayout = useRef(relayoutToken);
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || cy.nodes().length === 0) return;
    // Coincident nodes make fcose line everything up on a diagonal, so a
    // fresh instance randomises; later runs keep positions so the picture
    // stays stable while editing, and Rearrange shuffles on demand.
    const randomize = layoutFresh.current || lastRelayout.current !== relayoutToken;
    layoutFresh.current = false;
    lastRelayout.current = relayoutToken;
    const visible = cy.elements().not('.hidden');
    const run = visible.layout(buildLayoutOptions(layout, randomize));
    run.one('layoutstop', () => cy.animate({ fit: { eles: visible, padding: 40 }, duration: 250 }));
    run.run();
    // structureKey stands in for nodes/edges/view/layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structureKey, nodesKey, relayoutToken]);

  // ----- selection -----
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.batch(() => {
      cy.elements().unselect().removeClass('dim');
      if (!selected) return;
      const targets =
        selected.kind === 'system'
          ? cy.getElementById(selected.id)
          : cy.edges().filter((e) => String(e.data('integration')) === selected.id);
      if (targets.length === 0) return;
      targets.select();
      const focus =
        selected.kind === 'system'
          ? targets.closedNeighborhood().not('.hidden')
          : targets.union(targets.connectedNodes());
      cy.elements().addClass('dim');
      focus.removeClass('dim');
      cy.animate({ center: { eles: focus }, duration: 250 });
    });
  }, [selected, nodes, edges]);

  // ----- toolbar actions -----
  const lastFit = useRef(fitToken);
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || lastFit.current === fitToken) return;
    lastFit.current = fitToken;
    cy.animate({ fit: { eles: cy.elements().not('.hidden'), padding: 40 }, duration: 250 });
  }, [fitToken]);

  const lastPng = useRef(pngToken);
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || lastPng.current === pngToken) return;
    lastPng.current = pngToken;
    const link = document.createElement('a');
    link.href = cy.png({ full: true, scale: 2, bg: theme.palette.background.paper });
    link.download = pngFileName;
    link.click();
  }, [pngToken, pngFileName, theme]);

  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      <Box ref={containerRef} sx={{ position: 'absolute', inset: 0 }} />
      {tooltip && (
        <Paper
          elevation={3}
          sx={{
            position: 'absolute',
            left: tooltip.x,
            top: tooltip.y,
            px: 1.25,
            py: 0.75,
            maxWidth: 280,
            pointerEvents: 'none',
            zIndex: 5,
          }}
        >
          {tooltip.content}
        </Paper>
      )}
    </Box>
  );
}

function nodeTip(index: MapIndex, systemId: string): ReactNode {
  const s = index.systems[systemId]!;
  const owner = s.owner ? index.owners[s.owner] : undefined;
  return (
    <>
      <Typography variant='subtitle2'>{s.name}</Typography>
      <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
        {s.domain} · {enums.systemType[s.type]}
        {s.criticality ? ` · ${enums.criticality[s.criticality]}` : ''}
      </Typography>
      <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
        {details.integrationsCount(systemDegree(index, s.id))}
        {owner ? ` · ${details.ownerShort}: ${owner.name}` : ''}
      </Typography>
    </>
  );
}

function edgeTip(index: MapIndex, integrationId: string): ReactNode {
  const i = index.integrationById[integrationId]!;
  const from = index.systems[i.from]!;
  const to = index.systems[i.to]!;
  const via = i.via ? index.systems[i.via] : undefined;
  const owner = i.owner ? index.owners[i.owner] : undefined;
  return (
    <>
      <Typography variant='subtitle2'>{integrationLabel(i)}</Typography>
      <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
        {from.name} {i.direction === 'bidirectional' ? '⇄' : '→'} {to.name}
        {via ? ` · ${details.via} ${via.name}` : ` · ${details.pointToPoint}`}
      </Typography>
      <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
        {enums.pattern[i.pattern]}
        {i.technology ? ` · ${i.technology}` : ''}
        {i.frequency ? ` · ${enums.frequency[i.frequency]}` : ''}
      </Typography>
      {owner && (
        <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
          {details.ownerShort}: {owner.name}
        </Typography>
      )}
      {i.issues && i.issues.length > 0 && (
        <Typography variant='caption' color='warning.main' sx={{ display: 'block' }}>
          ⚠ {details.issuesCount(i.issues.length)}
        </Typography>
      )}
    </>
  );
}
