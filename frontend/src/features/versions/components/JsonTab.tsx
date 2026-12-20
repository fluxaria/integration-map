'use client';

import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useMemo, useRef, useState } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import { DetailSectionCard } from '@/shared/components/DetailSectionCard';
import { messages } from '@/shared/messages';
import { toArchitectureContent } from '../lib/content-form';
import { architectureContentSchema } from '../schemas/architecture-content.schema';
import type { VersionFormValues } from '../schemas/version-form.schema';
import type { ArchitectureContent } from '../types';

const copy = messages.versions.json;

interface JsonTabProps {
  control: Control<VersionFormValues>;
  fileName: string;
  onReplace: (content: ArchitectureContent) => void;
  disabled: boolean;
}

export function JsonTab({ control, fileName, onReplace, disabled }: JsonTabProps) {
  const values = useWatch({ control }) as VersionFormValues;
  const json = useMemo(() => JSON.stringify(toArchitectureContent(values), null, 2), [values]);

  const [draft, setDraft] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(json);
    setNotice(messages.common.copied);
  };

  const download = () => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const apply = () => {
    setNotice(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(draft);
    } catch {
      setProblems([copy.invalidJson]);
      return;
    }
    const result = architectureContentSchema.safeParse(parsed);
    if (!result.success) {
      setProblems(
        result.error.issues.map((issue) =>
          issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
        ),
      );
      return;
    }
    setProblems([]);
    setDraft('');
    onReplace(result.data);
    setNotice(copy.applied);
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setDraft(await file.text());
      setProblems([]);
    } catch {
      setProblems([copy.uploadFailed]);
    }
  };

  return (
    <Stack spacing={3}>
      <DetailSectionCard
        title={copy.title}
        description={copy.description}
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size='small' startIcon={<ContentCopyOutlinedIcon />} onClick={copyToClipboard}>
              {copy.copy}
            </Button>
            <Button size='small' startIcon={<DownloadOutlinedIcon />} onClick={download}>
              {copy.download}
            </Button>
          </Box>
        }
      >
        {notice && <Alert severity='success' onClose={() => setNotice(null)}>{notice}</Alert>}
        <Box
          component='pre'
          sx={{
            m: 0,
            p: 2,
            maxHeight: 480,
            overflow: 'auto',
            fontSize: 12,
            bgcolor: 'action.hover',
            borderRadius: 1,
          }}
        >
          {json}
        </Box>
        <TextField
          label={copy.replaceLabel}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          multiline
          minRows={6}
          maxRows={16}
          disabled={disabled}
          fullWidth
          slotProps={{ htmlInput: { style: { fontFamily: 'monospace', fontSize: 12 } } }}
        />
        {problems.length > 0 && (
          <Alert severity='error'>
            {copy.invalidContent}
            <Box component='ul' sx={{ m: 0, pl: 2.5 }}>
              {problems.slice(0, 20).map((problem, index) => (
                <li key={index}>{problem}</li>
              ))}
            </Box>
          </Alert>
        )}
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          <input
            ref={fileInput}
            type='file'
            accept='application/json,.json'
            hidden
            onChange={(event) => {
              void readFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <Button
            startIcon={<UploadFileOutlinedIcon />}
            onClick={() => fileInput.current?.click()}
            disabled={disabled}
          >
            {copy.upload}
          </Button>
          <Button variant='contained' onClick={apply} disabled={disabled || !draft.trim()}>
            {copy.apply}
          </Button>
        </Box>
      </DetailSectionCard>
    </Stack>
  );
}
