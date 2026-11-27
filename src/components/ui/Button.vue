<script setup lang="ts">
import { Primitive } from 'reka-ui'
defineOptions({ name: 'UiButton' })
withDefaults(
  defineProps<{
    variant?: 'default' | 'outline' | 'ghost'
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'default', type: 'button' },
)
</script>
<template>
  <Primitive
    as="button"
    :type="type"
    :disabled="disabled"
    :class="['button', `button--${variant}`]"
    ><slot
  /></Primitive>
</template>
