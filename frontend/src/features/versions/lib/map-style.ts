import type cytoscape from 'cytoscape';
import { ARROW_BY_PATTERN } from './map-graph';

// Visual language of the POC viewer, as a cytoscape stylesheet. Colours
// come in as tokens so the MUI theme decides them; label widths are
// measured with the canvas the caller provides.

export interface MapStyleTokens {
  surface: string;
  surface2: string;
  ink: string;
  ink2: string;
  via: string;
  p2p: string;
  accent: string;
  warn: string;
  font: string;
}

export const MAP_EDGE_VIA = '#8d8b84';
export const MAP_EDGE_P2P = '#ec835a';
export const MAP_WARN = '#fab219';

export type MeasureText = (text: string, font: string) => number;

export function buildMapStylesheet(t: MapStyleTokens, measure: MeasureText): cytoscape.StylesheetStyle[] {
  const labelWidth = (n: cytoscape.NodeSingular, font: string, pad: number) =>
    measure(String(n.data('label') ?? ''), font) + pad;
  const styles: cytoscape.StylesheetStyle[] = [
    {
      selector: 'node',
      style: {
        shape: 'round-rectangle',
        width: (n: cytoscape.NodeSingular) => labelWidth(n, `600 12px ${t.font}`, 22),
        height: 34,
        'background-color': t.surface,
        'border-width': 2.5,
        'border-color': 'data(color)',
        label: 'data(label)',
        'font-family': t.font,
        'font-size': 12,
        'font-weight': 600,
        color: t.ink,
        'text-valign': 'center',
        'text-halign': 'center',
        'overlay-opacity': 0,
        'transition-property': 'opacity',
        'transition-duration': 150,
      } as cytoscape.Css.Node,
    },
    { selector: 'node.crit-high', style: { 'border-width': 3.5 } },
    {
      selector: 'node.middleware',
      style: {
        shape: 'hexagon',
        'background-color': 'data(color)',
        color: '#ffffff',
        'border-width': 0,
        height: 64,
        width: (n: cytoscape.NodeSingular) => labelWidth(n, `700 13px ${t.font}`, 70),
        'font-size': 13,
        'font-weight': 700,
      } as cytoscape.Css.Node,
    },
    { selector: 'node.external', style: { 'border-style': 'dashed', 'background-color': t.surface2 } },
    { selector: 'node.st-legacy', style: { 'border-style': 'dashed' } },
    { selector: 'node.st-planned', style: { 'border-style': 'dotted', opacity: 0.7 } },
    { selector: 'node.st-deprecated', style: { opacity: 0.45 } },
    {
      selector: 'edge',
      style: {
        width: 2,
        'curve-style': 'bezier',
        'control-point-step-size': 50,
        'line-color': t.via,
        'target-arrow-color': t.via,
        'source-arrow-color': t.via,
        'target-arrow-shape': 'triangle',
        'arrow-scale': 1.15,
        label: '',
        'font-family': t.font,
        'font-size': 10.5,
        color: t.ink2,
        'text-background-color': t.surface,
        'text-background-opacity': 1,
        'text-background-padding': '3px',
        'text-background-shape': 'roundrectangle',
        'text-rotation': 'autorotate',
        'overlay-opacity': 0,
        'transition-property': 'opacity',
        'transition-duration': 150,
      } as cytoscape.Css.Edge,
    },
    {
      selector: 'edge.p2p',
      style: {
        'line-color': t.p2p,
        'target-arrow-color': t.p2p,
        'source-arrow-color': t.p2p,
        'line-style': 'dashed',
        'line-dash-pattern': [7, 4],
      },
    },
    { selector: 'edge.bidir', style: { 'source-arrow-shape': 'triangle' } },
    { selector: 'edge.st-planned', style: { 'line-style': 'dotted', 'line-dash-pattern': [2, 4], opacity: 0.6 } },
    { selector: 'edge.st-deprecated', style: { opacity: 0.35 } },
    { selector: 'edge.crit-high', style: { width: 2.6 } },
    { selector: 'edge.labeled', style: { label: 'data(label)' } },
    { selector: 'edge:selected', style: { width: 4, label: 'data(label)', 'z-index': 10 } },
    {
      selector: 'node:selected',
      style: {
        'underlay-color': t.accent,
        'underlay-opacity': 0.22,
        'underlay-padding': 7,
        'underlay-shape': 'round-rectangle',
      } as cytoscape.Css.Node,
    },
    {
      selector: 'node.match',
      style: {
        'underlay-color': t.warn,
        'underlay-opacity': 0.4,
        'underlay-padding': 7,
        'underlay-shape': 'round-rectangle',
      } as cytoscape.Css.Node,
    },
    { selector: '.dim', style: { opacity: 0.12 } },
    { selector: '.hidden', style: { display: 'none' } },
    { selector: '.hub-emph', style: { width: 3.2 } },
  ];
  for (const [pattern, shape] of Object.entries(ARROW_BY_PATTERN)) {
    styles.push({ selector: `edge.pat-${pattern}`, style: { 'target-arrow-shape': shape } as cytoscape.Css.Edge });
    styles.push({ selector: `edge.pat-${pattern}.bidir`, style: { 'source-arrow-shape': shape } as cytoscape.Css.Edge });
  }
  return styles;
}

export function buildLayoutOptions(layout: string, randomize: boolean): cytoscape.LayoutOptions {
  const animate = { animate: true, animationDuration: 450, padding: 50 };
  switch (layout) {
    case 'dagreLR':
      return { name: 'dagre', rankDir: 'LR', nodeSep: 40, rankSep: 150, ...animate } as cytoscape.LayoutOptions;
    case 'dagreTB':
      return { name: 'dagre', rankDir: 'TB', nodeSep: 50, rankSep: 120, ...animate } as cytoscape.LayoutOptions;
    case 'concentric':
      return {
        name: 'concentric',
        ...animate,
        minNodeSpacing: 70,
        startAngle: Math.PI / 2,
        // Middleware in the centre, then systems wired through it, then
        // the rest: the picture that makes point-to-point debt obvious.
        concentric: (n: cytoscape.NodeSingular) =>
          n.hasClass('middleware') ? 100 : n.connectedEdges('.via').not('.hidden').length ? 10 : 1,
        levelWidth: () => 5,
      } as cytoscape.LayoutOptions;
    case 'circle':
      return { name: 'circle', ...animate } as cytoscape.LayoutOptions;
    default:
      return {
        name: 'fcose',
        quality: 'proof',
        randomize,
        ...animate,
        nodeSeparation: 110,
        idealEdgeLength: () => 170,
        nodeRepulsion: () => 12000,
        edgeElasticity: () => 0.08,
        gravity: 0.2,
        tile: true,
      } as cytoscape.LayoutOptions;
  }
}
