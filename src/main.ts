import { createApp } from 'vue'
import App from './App.vue'
import { DEFAULT_LOCALE, setLocale } from './i18n'
import './assets/main.css'

setLocale(DEFAULT_LOCALE)
createApp(App).mount('#app')
