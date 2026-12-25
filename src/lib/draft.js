import { reactive } from 'vue'

/** Введённое в форму не пропадает при переходах и возврате со страницы «Спасибо».
 *  Живёт только в памяти вкладки — персональные данные нигде не сохраняются. */
export const draft = reactive({ name: '', phone: '', email: '', message: '', service: '', from: '', asked: '' })
