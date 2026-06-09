import type { ParsedLine } from '../../types/teleprompter'

const sentencePattern = /[^.!?;:]+[.!?;:]+|[^.!?;:]+$/g

export function splitScript(script: string): ParsedLine[] {
  const paragraphs = script
    .split(/\n\s*\n/g)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  const lines = paragraphs.flatMap((paragraph) => {
    const matches = paragraph.match(sentencePattern) ?? []
    return matches
      .map((sentence) => sentence.trim())
      .filter(Boolean)
  })

  return lines.map((text, index) => ({
    id: `line-${index + 1}`,
    index,
    text,
  }))
}
