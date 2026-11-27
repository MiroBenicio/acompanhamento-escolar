export type Subject = { id: string; name: string; teacher?: string }
export type Student = { id: string; name: string; username: string }
export type Grade = {
  id: string
  subject_id: string
  student_id?: string
  label: string
  score: number
}
export type Enrollment = { subject_id: string; student_id: string }
export type Account = { name: string; role: 'teacher' | 'student' }
export type Dashboard = {
  subjects: Subject[]
  grades: Grade[]
  students?: Student[]
  enrollments?: Enrollment[]
}
export type Page = 'overview' | 'subject' | 'students'
