export const examSectionLabels = {
  single: 'Trắc nghiệm',
  true_false_group: 'Đúng/Sai',
  short_answer: 'Trả lời ngắn',
  essay: 'Tự luận',
} as const

export type ExamSectionType = keyof typeof examSectionLabels
export type ExamFormat = 'sections' | 'bank' | 'pdf'

export interface ExamSection {
  id: number
  type: ExamSectionType
  title?: string | null
}

export interface ExamQuestionGroup<T> {
  section: ExamSection
  questions: T[]
}

export interface ScannedExamSection<T> {
  type: ExamSectionType
  title?: string | null
  questions: T[]
}

export function getExamSectionHeading(index: number, type: ExamSectionType, title?: string | null) {
  return title?.trim() || `Phần ${index}. ${examSectionLabels[type]}`
}

export function matchScannedExamSections<T>(selected: ExamSection[], scanned: ScannedExamSection<T>[]): ExamQuestionGroup<T>[] {
  if (!selected.length) {
    return scanned.map(({ type, title, questions }, index) => ({ section: { id: index + 1, type, title }, questions }))
  }

  const questionsBySection = new Map<number, T[]>()
  const occurrences = new Map<ExamSectionType, number>()
  for (const { type, questions } of scanned) {
    const matches = selected.filter((section) => section.type === type)
    if (!matches.length || !questions.length) continue
    const occurrence = occurrences.get(type) ?? 0
    const target = matches[Math.min(occurrence, matches.length - 1)]
    occurrences.set(type, occurrence + 1)
    questionsBySection.set(target.id, [...(questionsBySection.get(target.id) ?? []), ...questions])
  }
  return selected.flatMap((section) => {
    const questions = questionsBySection.get(section.id)
    return questions ? [{ section, questions }] : []
  })
}

export function getExamSectionType(question: { type?: string; options?: unknown[] }): ExamSectionType {
  if (question.type === 'true_false') return 'true_false_group'
  if (question.type === 'true_false_group' || question.type === 'short_answer' || question.type === 'essay') {
    return question.type
  }
  return !question.type && !question.options?.length ? 'essay' : 'single'
}

export function groupExamQuestions<T extends {
  type?: string
  section_index?: number | null
  section_title?: string | null
  options?: unknown[]
}>(
  questions: T[]
) {
  const groups: ExamQuestionGroup<T>[] = []
  let previousIndex: number | null | undefined
  for (const question of questions) {
    const type = getExamSectionType(question)
    const index = question.section_index ?? null
    let group = groups.at(-1)
    if (!group || group.section.type !== type || previousIndex !== index) {
      group = { section: { id: groups.length + 1, type, title: question.section_title }, questions: [] }
      groups.push(group)
    }
    group.questions.push(question)
    previousIndex = index
  }
  return groups
}
