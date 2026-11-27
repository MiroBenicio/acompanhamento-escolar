<script setup lang="ts">
import { BookOpen, Users, ChevronRight, LogOut } from 'lucide-vue-next'
import type { Account, Page } from '../types'
defineProps<{ me: Account; view: Page }>()
const emit = defineEmits<{
  navigate: [page: 'overview' | 'students']
  signOut: []
}>()
</script>
<template>
  <aside class="sidebar">
    <div class="brand">
      <span class="brand-icon"><BookOpen :size="19" /></span
      ><strong>caderno<span>.</span></strong>
    </div>
    <p class="sidebar-label">
      ÁREA {{ me.role === 'teacher' ? 'DO PROFESSOR' : 'DO ALUNO' }}
    </p>
    <nav aria-label="Menu principal">
      <button
        :class="{ active: view === 'overview' || view === 'subject' }"
        @click="emit('navigate', 'overview')"
      >
        <BookOpen :size="18" /> Disciplinas <ChevronRight :size="15" /></button
      ><button
        v-if="me.role === 'teacher'"
        :class="{ active: view === 'students' }"
        @click="emit('navigate', 'students')"
      >
        <Users :size="18" /> Alunos <ChevronRight :size="15" />
      </button>
    </nav>
    <div class="sidebar-bottom">
      <div class="avatar">{{ me.name.charAt(0).toUpperCase() }}</div>
      <div>
        <strong>{{ me.name }}</strong
        ><small>{{ me.role === 'teacher' ? 'Professor' : 'Aluno' }}</small>
      </div>
      <button
        class="icon-button"
        title="Sair"
        aria-label="Sair"
        @click="emit('signOut')"
      >
        <LogOut :size="17" />
      </button>
    </div>
  </aside>
</template>
