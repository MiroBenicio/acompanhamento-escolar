<script setup lang="ts">
import { BookOpen, ArrowUpRight, ChevronRight, Plus } from 'lucide-vue-next'
import Button from './ui/Button.vue'
import type { Account, Subject, Enrollment } from '../types'
defineProps<{
  me: Account
  subjects: Subject[]
  enrollments: Enrollment[]
  busy: boolean
}>()
const emit = defineEmits<{ openSubject: [id: string]; createSubject: [] }>()
const subjectName = defineModel<string>('subjectName', { required: true })
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">VISÃO GERAL</p>
      <h1>Olá, {{ me.name.split(' ')[0] }}<span class="period">.</span></h1>
      <p class="muted">
        {{
          me.role === 'teacher'
            ? 'Organize suas disciplinas e acompanhe seus alunos.'
            : 'Acompanhe suas disciplinas e seu desempenho.'
        }}
      </p>
    </div>
    <div class="heading-number">01 <span>/ DISCIPLINAS</span></div>
  </div>
  <section class="section">
    <div class="section-heading">
      <div>
        <p class="eyebrow">SEU ESPAÇO</p>
        <h2>
          Disciplinas
          <sup>{{ subjects.length.toString().padStart(2, '0') }}</sup>
        </h2>
      </div>
      <span class="muted small">{{
        me.role === 'teacher'
          ? 'Suas turmas em um só lugar'
          : 'Sua grade curricular'
      }}</span>
    </div>
    <div v-if="subjects.length" class="subject-grid">
      <button
        v-for="(s, i) in subjects"
        :key="s.id"
        class="subject-card"
        @click="emit('openSubject', s.id)"
      >
        <div class="card-top">
          <span>{{ String(i + 1).padStart(2, '0') }} / DISCIPLINA</span
          ><ArrowUpRight :size="19" />
        </div>
        <BookOpen :size="25" stroke-width="1.4" />
        <h3>{{ s.name }}</h3>
        <p>
          {{
            me.role === 'student'
              ? s.teacher
              : `${enrollments.filter((e) => e.subject_id === s.id).length} alunos`
          }}
        </p>
        <div class="card-bottom">
          Ver disciplina <ChevronRight :size="15" />
        </div>
      </button>
    </div>
    <div v-else class="empty">
      <BookOpen :size="25" />
      <h3>Nenhuma disciplina por aqui</h3>
      <p>
        {{
          me.role === 'teacher'
            ? 'Crie sua primeira disciplina para começar.'
            : 'Suas disciplinas aparecerão após a matrícula.'
        }}
      </p>
    </div>
    <form
      v-if="me.role === 'teacher'"
      class="inline-form add-subject"
      @submit.prevent="emit('createSubject')"
    >
      <label
        >Nova disciplina<input
          v-model="subjectName"
          required
          maxlength="100"
          placeholder="Ex.: Matemática" /></label
      ><Button type="submit" :disabled="busy"
        ><Plus :size="16" /> Criar disciplina</Button
      >
    </form>
  </section>
</template>
