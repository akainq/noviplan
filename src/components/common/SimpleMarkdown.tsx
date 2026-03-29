'use client';

import { useMemo } from 'react';

interface SimpleMarkdownProps {
  content: string;
  className?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inlineMarkdown(text: string): string {
  let result = escapeHtml(text);
  result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  result = result.replace(/`(.+?)`/g, '<code class="rounded bg-[var(--hover-bg)] px-1 py-0.5 text-[11px]">$1</code>');
  result = result.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" class="text-[var(--accent)] underline">$1</a>');
  return result;
}

export function SimpleMarkdown({ content, className }: SimpleMarkdownProps) {
  const html = useMemo(() => {
    const lines = content.split('\n');
    const parts: string[] = [];
    let inTable = false;
    let tableRows: string[][] = [];

    function flushTable() {
      if (tableRows.length === 0) return;
      parts.push('<div class="overflow-x-auto"><table class="w-full text-left text-xs border-collapse">');
      tableRows.forEach((cells, idx) => {
        const tag = idx === 0 ? 'th' : 'td';
        const cellClass = idx === 0
          ? 'border-b border-[var(--border)] px-2 py-1.5 font-medium text-[var(--foreground)]'
          : 'border-b border-[var(--border)] px-2 py-1.5 text-[var(--muted)]';
        parts.push('<tr>');
        cells.forEach((cell) => {
          parts.push(`<${tag} class="${cellClass}">${inlineMarkdown(cell.trim())}</${tag}>`);
        });
        parts.push('</tr>');
      });
      parts.push('</table></div>');
      tableRows = [];
      inTable = false;
    }

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        const cells = trimmed.slice(1, -1).split('|');
        if (cells.every((c) => /^[\s-:]+$/.test(c))) continue;
        inTable = true;
        tableRows.push(cells);
        continue;
      }

      if (inTable) flushTable();

      if (trimmed === '') {
        parts.push('<div class="h-2"></div>');
      } else if (trimmed.startsWith('# ')) {
        parts.push(`<h2 class="text-base font-bold text-[var(--foreground)] mt-3 mb-1">${inlineMarkdown(trimmed.slice(2))}</h2>`);
      } else if (trimmed.startsWith('## ')) {
        parts.push(`<h3 class="text-sm font-semibold text-[var(--foreground)] mt-2.5 mb-1">${inlineMarkdown(trimmed.slice(3))}</h3>`);
      } else if (trimmed.startsWith('### ')) {
        parts.push(`<h4 class="text-xs font-semibold text-[var(--foreground)] mt-2 mb-0.5">${inlineMarkdown(trimmed.slice(4))}</h4>`);
      } else if (trimmed.startsWith('- [ ] ')) {
        parts.push(`<div class="flex items-start gap-1.5 ml-1"><span class="mt-0.5 h-3.5 w-3.5 rounded border border-[var(--border)] flex-shrink-0"></span><span class="text-xs text-[var(--foreground)]">${inlineMarkdown(trimmed.slice(6))}</span></div>`);
      } else if (trimmed.startsWith('- [x] ')) {
        parts.push(`<div class="flex items-start gap-1.5 ml-1"><span class="mt-0.5 h-3.5 w-3.5 rounded bg-[#10B981] flex-shrink-0 flex items-center justify-center text-white text-[8px]">✓</span><span class="text-xs text-[var(--foreground)] line-through opacity-60">${inlineMarkdown(trimmed.slice(6))}</span></div>`);
      } else if (/^[-*] /.test(trimmed)) {
        const indent = line.search(/\S/);
        const ml = indent > 0 ? `ml-${Math.min(indent, 8)}` : '';
        parts.push(`<div class="flex items-start gap-1.5 ${ml}"><span class="mt-1.5 h-1 w-1 rounded-full bg-[var(--muted)] flex-shrink-0"></span><span class="text-xs text-[var(--foreground)]">${inlineMarkdown(trimmed.slice(2))}</span></div>`);
      } else if (/^\d+\. /.test(trimmed)) {
        const match = trimmed.match(/^(\d+)\. (.*)$/);
        if (match) {
          parts.push(`<div class="flex items-start gap-1.5"><span class="text-xs font-medium text-[var(--muted)] min-w-[1rem] text-right">${match[1]}.</span><span class="text-xs text-[var(--foreground)]">${inlineMarkdown(match[2])}</span></div>`);
        }
      } else {
        parts.push(`<p class="text-xs text-[var(--foreground)] leading-relaxed">${inlineMarkdown(trimmed)}</p>`);
      }
    }

    if (inTable) flushTable();

    return parts.join('\n');
  }, [content]);

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
