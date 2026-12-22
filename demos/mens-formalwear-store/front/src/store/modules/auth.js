import { defineStore } from 'pinia'

import { CUSTOMER_KEY, TOKEN_KEY } from '@/store/constants'

function readCustomer() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY) || 'null')
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('customer-auth', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || '',
    customer: readCustomer(),
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.token),
  },
  actions: {
    setSession(token, customer) {
      this.token = token
      this.customer = customer
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer))
    },
    clearSession() {
      this.token = ''
      this.customer = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(CUSTOMER_KEY)
    },
  },
})
