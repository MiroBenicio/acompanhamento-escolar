<script setup lang="ts">
import { BookOpen, ArrowUpRight } from 'lucide-vue-next'
import Button from './ui/Button.vue'
import { computed } from 'vue'
defineProps<{ busy: boolean; error: string; notice: string }>()
const emit = defineEmits<{
  signIn: []
  createInitialAccount: []
  clearFeedback: []
}>()
const setupMode = defineModel<boolean>('setupMode', { required: true })
function toggleMode() {
  setupMode.value = !setupMode.value
  emit('clearFeedback')
}
const login = defineModel<{ username: string; password: string }>('login', {
  required: true,
})
const loginUsername = computed({
  get: () => login.value.username,
  set: (value) => {
    login.value = { ...login.value, username: value }
  },
})
const loginPassword = computed({
  get: () => login.value.password,
  set: (value) => {
    login.value = { ...login.value, password: value }
  },
})
const setup = defineModel<{
  secret: string
  name: string
  username: string
  password: string
}>('setup', { required: true })
const setupSecret = computed({
  get: () => setup.value.secret,
  set: (value) => {
    setup.value = { ...setup.value, secret: value }
  },
})
const setupName = computed({
  get: () => setup.value.name,
  set: (value) => {
    setup.value = { ...setup.value, name: value }
  },
})
const setupUsername = computed({
  get: () => setup.value.username,
  set: (value) => {
    setup.value = { ...setup.value, username: value }
  },
})
const setupPassword = computed({
  get: () => setup.value.password,
  set: (value) => {
    setup.value = { ...setup.value, password: value }
  },
})
</script>
<template>
  <main class="auth-layout">
    <div class="auth-brand">
      <div class="brand">
        <span class="brand-icon"><BookOpen :size="19" /></span
        ><strong>caderno<span>.</span></strong>
      </div>
      <div class="auth-copy">
        <p class="eyebrow">ACOMPANHAMENTO ESCOLAR</p>
        <h1>O aprendizado,<br /><em>mais de perto.</em></h1>
        <p>
          Um espaço simples para organizar disciplinas e acompanhar a trajetória
          de cada aluno.
        </p>
      </div>
      <div class="auth-foot">EDUCAÇÃO EM MOVIMENTO <span>01 / 01</span></div>
    </div>
    <div class="auth-main">
      <div class="auth-box">
        <p class="eyebrow">BEM-VINDO AO CADERNO</p>
        <h2>{{ setupMode ? 'Primeiro acesso' : 'Entre na sua conta' }}</h2>
        <p class="muted">
          {{
            setupMode
              ? 'Configure a conta inicial de professor.'
              : 'Acesse suas disciplinas e notas em um só lugar.'
          }}
        </p>
        <div v-if="error" class="alert" role="alert">{{ error }}</div>
        <div v-if="notice" class="notice" role="status">{{ notice }}</div>
        <form v-if="!setupMode" @submit.prevent="emit('signIn')" class="form">
          <label
            >Usuário<input
              v-model="loginUsername"
              autocomplete="username"
              required
              placeholder="Seu usuário" /></label
          ><label
            >Senha<input
              v-model="loginPassword"
              type="password"
              autocomplete="current-password"
              required
              placeholder="Sua senha" /></label
          ><Button type="submit" :disabled="busy"
            >Entrar <ArrowUpRight :size="16"
          /></Button>
        </form>
        <form
          v-else
          @submit.prevent="emit('createInitialAccount')"
          class="form"
        >
          <label
            >Código de configuração<input
              v-model="setupSecret"
              type="password"
              required /></label
          ><label>Nome<input v-model="setupName" required /></label
          ><label>Usuário<input v-model="setupUsername" required /></label
          ><label
            >Senha<input
              v-model="setupPassword"
              type="password"
              minlength="10"
              required /></label
          ><Button type="submit" :disabled="busy">Criar conta</Button>
        </form>
        <button class="text-button setup-link" @click="toggleMode">
          {{ setupMode ? 'Voltar para entrar' : 'Configurar primeiro acesso' }}
        </button>
      </div>
      <p class="auth-bottom">Uma ferramenta para aprender e acompanhar.</p>
    </div>
  </main>
</template>
