<script setup lang="ts">
import { Users, Plus } from 'lucide-vue-next'
import Button from './ui/Button.vue'
import type { Student } from '../types'
defineProps<{ students: Student[]; busy: boolean }>()
const emit = defineEmits<{ createStudent: [] }>()
import { computed } from 'vue'
const student = defineModel<{
  name: string
  username: string
  password: string
}>('student', { required: true })
const studentName = computed({
  get: () => student.value.name,
  set: (value) => {
    student.value = { ...student.value, name: value }
  },
})
const studentUsername = computed({
  get: () => student.value.username,
  set: (value) => {
    student.value = { ...student.value, username: value }
  },
})
const studentPassword = computed({
  get: () => student.value.password,
  set: (value) => {
    student.value = { ...student.value, password: value }
  },
})
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">GESTÃO</p>
      <h1>Alunos<span class="period">.</span></h1>
      <p class="muted">Cadastre alunos para matriculá-los nas disciplinas.</p>
    </div>
    <div class="heading-number">02 <span>/ ALUNOS</span></div>
  </div>
  <div class="two-col">
    <section>
      <div class="section-heading">
        <div>
          <p class="eyebrow">CADASTRADOS</p>
          <h2>
            Alunos
            <sup>{{ students.length.toString().padStart(2, '0') }}</sup>
          </h2>
        </div>
      </div>
      <div v-if="students.length" class="list">
        <div v-for="s in students" :key="s.id" class="list-row">
          <div class="avatar">{{ s.name.charAt(0).toUpperCase() }}</div>
          <div>
            <strong>{{ s.name }}</strong
            ><small>@{{ s.username }}</small>
          </div>
        </div>
      </div>
      <div v-else class="empty">
        <Users :size="24" />
        <h3>Nenhum aluno cadastrado</h3>
        <p>Adicione o primeiro aluno ao lado.</p>
      </div>
    </section>
    <section class="panel">
      <p class="eyebrow">NOVO CADASTRO</p>
      <h2>Adicionar aluno</h2>
      <p class="muted small">
        Compartilhe o usuário e a senha diretamente com o aluno.
      </p>
      <form class="form" @submit.prevent="emit('createStudent')">
        <label
          >Nome completo<input
            v-model="studentName"
            required
            maxlength="100"
            placeholder="Nome do aluno" /></label
        ><label
          >Usuário<input
            v-model="studentUsername"
            required
            maxlength="80"
            placeholder="Ex.: maria.silva" /></label
        ><label
          >Senha inicial<input
            v-model="studentPassword"
            type="password"
            required
            minlength="10"
            placeholder="Mínimo de 10 caracteres" /></label
        ><Button type="submit" :disabled="busy"
          ><Plus :size="16" /> Cadastrar aluno</Button
        >
      </form>
    </section>
  </div>
</template>
