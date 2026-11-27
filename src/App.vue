<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppSidebar from './components/AppSidebar.vue'
import AuthScreen from './components/AuthScreen.vue'
import type {
  Account,
  Dashboard,
  Enrollment,
  Grade,
  Page,
  Student,
  Subject,
} from './types'
type ApiResponses = {
  me: Account
  login: Account
  data: Dashboard
} & Record<
  'bootstrap' | 'logout' | 'students' | 'subjects' | 'enrollments' | 'grades',
  { ok: boolean }
>
const me = ref<Account | null>(null),
  loading = ref(true),
  busy = ref(false),
  error = ref(''),
  notice = ref(''),
  router = useRouter()
const route = useRoute()
const selected = computed(() => String(route.params.id ?? ''))
const view = computed<Page>(() =>
  route.name === 'subject'
    ? 'subject'
    : route.name === 'students' && me.value?.role === 'teacher'
      ? 'students'
      : 'overview',
)
const subjects = ref<Subject[]>([]),
  students = ref<Student[]>([]),
  enrollments = ref<Enrollment[]>([]),
  grades = ref<Grade[]>([])
const login = ref({ username: '', password: '' }),
  setup = ref({ secret: '', name: '', username: '', password: '' }),
  student = ref({ name: '', username: '', password: '' }),
  subjectName = ref(''),
  enrollment = ref({ student_id: '' }),
  grade = ref({ student_id: '', label: '', score: '' as string | number })
const setupMode = ref(false)
const current = computed(() =>
  subjects.value.find((s) => s.id === selected.value),
)
const enrolled = computed(() =>
  students.value.filter((s) =>
    enrollments.value.some(
      (e) => e.subject_id === selected.value && e.student_id === s.id,
    ),
  ),
)
const available = computed(() =>
  students.value.filter((s) => !enrolled.value.some((e) => e.id === s.id)),
)
const selectedGrades = computed(() =>
  grades.value.filter((g) => g.subject_id === selected.value),
)
async function api<Path extends keyof ApiResponses>(
  path: Path,
  data?: object,
): Promise<ApiResponses[Path]> {
  const res = await fetch('/api/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  const result: unknown = await res.json()
  if (!res.ok)
    throw new Error(
      result &&
        typeof result === 'object' &&
        'error' in result &&
        typeof result.error === 'string'
        ? result.error
        : 'Erro de conexão.',
    )
  return result as ApiResponses[Path]
}
async function refresh() {
  const d = await api('data')
  subjects.value = d.subjects
  grades.value = d.grades
  students.value = d.students || []
  enrollments.value = d.enrollments || []
}
async function action(fn: () => Promise<void>, message = '') {
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    await fn()
    notice.value = message
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Erro inesperado.'
  } finally {
    busy.value = false
  }
}
onMounted(async () => {
  try {
    me.value = await api('me')
    await refresh()
  } catch {
    me.value = null
  } finally {
    loading.value = false
  }
})
function clearFeedback() {
  error.value = ''
  notice.value = ''
}
function navigate(page: 'overview' | 'students') {
  void router.push({ name: page })
}
function openSubject(id: string) {
  void router.push({ name: 'subject', params: { id } })
}
watch(
  () => route.fullPath,
  () => {
    clearFeedback()
    enrollment.value = { student_id: '' }
    grade.value = { student_id: '', label: '', score: '' }
  },
)
watch([loading, me, () => route.name], () => {
  if (loading.value) return
  if (!me.value && route.name !== 'login') {
    void router.replace({ name: 'login', query: { next: route.fullPath } })
  } else if (me.value && route.name === 'login') {
    const next = route.query.next
    const target =
      typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
        ? router.resolve(next)
        : null
    void router.replace(
      target &&
        (target.name === 'overview' ||
          target.name === 'subject' ||
          (target.name === 'students' && me.value.role === 'teacher'))
        ? target.fullPath
        : { name: 'overview' },
    )
  } else if (me.value?.role === 'student' && route.name === 'students') {
    void router.replace({ name: 'overview' })
  }
})
async function createInitialAccount() {
  await action(async () => {
    await api('bootstrap', setup.value)
    login.value.username = setup.value.username
    setupMode.value = false
    setup.value = { secret: '', name: '', username: '', password: '' }
  }, 'Conta criada. Entre para continuar.')
}
async function signIn() {
  await action(async () => {
    const account = await api('login', login.value)
    login.value.password = ''
    await refresh()
    me.value = account
  })
}
async function signOut() {
  await action(async () => {
    await api('logout', {})
    me.value = null
    await router.replace({ name: 'login' })
  })
}
async function createStudent() {
  await action(async () => {
    await api('students', student.value)
    student.value = { name: '', username: '', password: '' }
    await refresh()
  }, 'Aluno cadastrado.')
}
async function createSubject() {
  await action(async () => {
    await api('subjects', { name: subjectName.value })
    subjectName.value = ''
    await refresh()
  }, 'Disciplina criada.')
}
async function enroll() {
  await action(async () => {
    await api('enrollments', {
      subject_id: selected.value,
      student_id: enrollment.value.student_id,
    })
    enrollment.value.student_id = ''
    await refresh()
  }, 'Aluno matriculado.')
}
async function addGrade() {
  await action(async () => {
    await api('grades', { subject_id: selected.value, ...grade.value })
    grade.value = { student_id: '', label: '', score: '' }
    await refresh()
  }, 'Nota registrada.')
}
</script>
<template>
  <div v-if="loading" class="loading">Caderno <span>·</span> Carregando</div>
  <AuthScreen
    v-else-if="!me"
    v-model:login="login"
    v-model:setup="setup"
    v-model:setup-mode="setupMode"
    :busy="busy"
    :error="error"
    :notice="notice"
    @sign-in="signIn"
    @create-initial-account="createInitialAccount"
    @clear-feedback="clearFeedback"
  />
  <div v-else class="app-shell">
    <AppSidebar
      :me="me"
      :view="view"
      @navigate="navigate"
      @sign-out="signOut"
    />
    <div class="content">
      <header class="topbar">
        <span>ACOMPANHAMENTO ESCOLAR</span
        ><span>{{
          me.role === 'teacher' ? 'ÁREA DO PROFESSOR' : 'ÁREA DO ALUNO'
        }}</span>
      </header>
      <main class="page">
        <div v-if="error" class="alert" role="alert">{{ error }}</div>
        <div v-if="notice" class="notice" role="status">{{ notice }}</div>

        <RouterView v-slot="{ Component, route: activeRoute }">
          <component
            :is="Component"
            v-if="activeRoute.name === 'students' && me.role === 'teacher'"
            v-model:student="student"
            :students="students"
            :busy="busy"
            @create-student="createStudent"
          />
          <component
            :is="Component"
            v-else-if="activeRoute.name === 'subject' && current"
            v-model:enrollment="enrollment"
            v-model:grade="grade"
            :me="me"
            :current="current"
            :enrolled="enrolled"
            :available="available"
            :selected-grades="selectedGrades"
            :busy="busy"
            @back="navigate('overview')"
            @enroll="enroll"
            @add-grade="addGrade"
          />
          <div v-else-if="activeRoute.name === 'subject'" class="empty">
            <h2>Disciplina indisponível</h2>
            <RouterLink :to="{ name: 'overview' }">Ver disciplinas</RouterLink>
          </div>
          <component
            :is="Component"
            v-else-if="activeRoute.name === 'overview'"
            v-model:subject-name="subjectName"
            :me="me"
            :subjects="subjects"
            :enrollments="enrollments"
            :busy="busy"
            @create-subject="createSubject"
            @open-subject="openSubject"
          />
        </RouterView>
        <footer class="page-footer">
          <span>CADERNO · ACOMPANHAMENTO ESCOLAR</span
          ><span>EDUCAÇÃO EM MOVIMENTO</span>
        </footer>
      </main>
    </div>
  </div>
</template>
