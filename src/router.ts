import { createRouter, createWebHistory } from 'vue-router'
import AuthScreen from './components/AuthScreen.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: { name: 'overview' } },
    {
      path: '/entrar',
      component: AuthScreen,
      name: 'login',
    },
    {
      path: '/disciplinas',
      component: () => import('./components/SubjectsScreen.vue'),
      name: 'overview',
    },
    {
      path: '/disciplinas/:id',
      component: () => import('./components/SubjectScreen.vue'),
      name: 'subject',
    },
    {
      path: '/alunos',
      component: () => import('./components/StudentsScreen.vue'),
      name: 'students',
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'overview' } },
  ],
})
