export type ParsedLine = {
  id: string
  index: number
  text: string
}

export type TeleprompterState = {
  script: string
  currentLine: number
  fontSize: number
  isPlaying: boolean
  wordsPerMinute: number
  textWidth: number
  mirror: boolean
}
