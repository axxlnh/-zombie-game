export const runScore = (kills: number, cleared: number) => kills * 25 + cleared * 150
export const formatScore = (score: number) => score.toLocaleString('ko-KR')
