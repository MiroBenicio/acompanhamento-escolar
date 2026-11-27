<script setup lang="ts">
import { ArrowLeft, GraduationCap, Users, Plus } from 'lucide-vue-next'
import Button from './ui/Button.vue'
import type { Account, Subject, Student, Grade } from '../types'
import { computed } from 'vue'
defineProps<{
  me: Account
  current: Subject
  enrolled: Student[]
  available: Student[]
  selectedGrades: Grade[]
  busy: boolean
}>()
const emit = defineEmits<{ back: []; enroll: []; addGrade: [] }>()
const enrollment = defineModel<{ student_id: string }>('enrollment', {
  required: true,
})
const enrollmentStudentId = computed({
  get: () => enrollment.value.student_id,
  set: (value) => {
    enrollment.value = { ...enrollment.value, student_id: value }
  },
})
const grade = defineModel<{
  student_id: string
  label: string
  score: number | string
}>('grade', { required: true })
const gradeStudentId = computed({
  get: () => grade.value.student_id,
  set: (value) => {
    grade.value = { ...grade.value, student_id: value }
  },
})
const gradeLabel = computed({
  get: () => grade.value.label,
  set: (value) => {
    grade.value = { ...grade.value, label: value }
  },
})
const gradeScore = computed({
  get: () => grade.value.score,
  set: (value) => {
    grade.value = { ...grade.value, score: value }
  },
})
const average = (list: Grade[]) =>
  list.length
    ? (list.reduce((sum, g) => sum + g.score, 0) / list.length)
        .toFixed(1)
        .replace('.', ',')
    : '—'
</script>
<template>
  <button class="back" @click="emit('back')">
    <ArrowLeft :size="15" /> Todas as disciplinas
  </button>
  <div class="page-heading detail-heading">
    <div>
      <p class="eyebrow">DISCIPLINA</p>
      <h1>{{ current.name }}<span class="period">.</span></h1>
      <p class="muted">
        {{
          me.role === 'teacher'
            ? 'Matrículas e notas desta disciplina.'
            : `Professor(a): ${current.teacher}`
        }}
      </p>
    </div>
    <div v-if="me.role === 'student'" class="average">
      <span>MÉDIA DAS NOTAS</span><strong>{{ average(selectedGrades) }}</strong>
    </div>
  </div>
  <div v-if="me.role === 'student'" class="section">
    <div class="section-heading">
      <div>
        <p class="eyebrow">SEU DESEMPENHO</p>
        <h2>
          Avaliações
          <sup>{{ selectedGrades.length.toString().padStart(2, '0') }}</sup>
        </h2>
      </div>
      <span class="muted small">Média aritmética simples</span>
    </div>
    <div v-if="selectedGrades.length" class="list">
      <div v-for="g in selectedGrades" :key="g.id" class="list-row">
        <div class="grade-icon"><GraduationCap :size="19" /></div>
        <strong>{{ g.label }}</strong
        ><b class="score"
          >{{ Number(g.score).toFixed(1).replace('.', ',') }}
          <small>/ 10</small></b
        >
      </div>
    </div>
    <div v-else class="empty">
      <GraduationCap :size="24" />
      <h3>Ainda não há notas</h3>
      <p>As avaliações aparecerão aqui quando forem registradas.</p>
    </div>
  </div>
  <div v-else class="two-col">
    <section>
      <div class="section-heading">
        <div>
          <p class="eyebrow">ACOMPANHAMENTO</p>
          <h2>
            Alunos matriculados
            <sup>{{ enrolled.length.toString().padStart(2, '0') }}</sup>
          </h2>
        </div>
      </div>
      <div v-if="enrolled.length" class="list">
        <div v-for="s in enrolled" :key="s.id" class="student-detail">
          <div class="list-row">
            <div class="avatar">
              {{ s.name.charAt(0).toUpperCase() }}
            </div>
            <div>
              <strong>{{ s.name }}</strong
              ><small>@{{ s.username }}</small>
            </div>
            <b class="score"
              >{{
                average(selectedGrades.filter((g) => g.student_id === s.id))
              }}
              <small>média</small></b
            >
          </div>
          <div
            v-if="selectedGrades.some((g) => g.student_id === s.id)"
            class="grade-lines"
          >
            <div
              v-for="g in selectedGrades.filter((g) => g.student_id === s.id)"
              :key="g.id"
            >
              <span>{{ g.label }}</span
              ><b>{{ Number(g.score).toFixed(1).replace('.', ',') }}</b>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="empty">
        <Users :size="24" />
        <h3>Sem matrículas</h3>
        <p>Matricule um aluno para registrar suas notas.</p>
      </div>
    </section>
    <div class="stack">
      <section class="panel">
        <p class="eyebrow">DISCIPLINA</p>
        <h2>Matricular aluno</h2>
        <form class="form" @submit.prevent="emit('enroll')">
          <label
            >Aluno<select v-model="enrollmentStudentId" required>
              <option value="" disabled>Selecione um aluno</option>
              <option v-for="s in available" :key="s.id" :value="s.id">
                {{ s.name }}
              </option>
            </select></label
          ><Button type="submit" :disabled="busy || !available.length"
            ><Plus :size="16" /> Matricular</Button
          >
        </form>
        <p v-if="!available.length" class="muted small">
          Cadastre alunos na seção Alunos para matriculá-los aqui.
        </p>
      </section>
      <section class="panel">
        <p class="eyebrow">AVALIAÇÃO</p>
        <h2>Registrar nota</h2>
        <form class="form" @submit.prevent="emit('addGrade')">
          <label
            >Aluno<select v-model="gradeStudentId" required>
              <option value="" disabled>Selecione um aluno</option>
              <option v-for="s in enrolled" :key="s.id" :value="s.id">
                {{ s.name }}
              </option>
            </select></label
          ><label
            >Avaliação<input
              v-model="gradeLabel"
              required
              maxlength="100"
              placeholder="Ex.: Prova 1" /></label
          ><label
            >Nota de 0 a 10<input
              v-model="gradeScore"
              type="number"
              min="0"
              max="10"
              step="0.1"
              required
              placeholder="0,0" /></label
          ><Button type="submit" :disabled="busy || !enrolled.length"
            ><Plus :size="16" /> Registrar nota</Button
          >
        </form>
      </section>
    </div>
  </div>
</template>
