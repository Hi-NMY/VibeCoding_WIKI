import { defineStore } from 'pinia'

import {
  addCartItem,
  deleteCartItem,
  getCart,
  updateAllCartSelected,
  updateCartQuantity,
  updateCartSelected,
} from '@/api/commerce/cart'

export const useCartStore = defineStore('customer-cart', {
  state: () => ({
    items: [],
    loading: false,
    loaded: false,
  }),
  getters: {
    itemCount: (state) => state.items.reduce((total, item) => total + item.quantity, 0),
    selectedQuantity: (state) =>
      state.items
        .filter((item) => item.selected && item.status !== 'INVALID' && item.status !== 'SOLD_OUT')
        .reduce((total, item) => total + item.quantity, 0),
  },
  actions: {
    async loadCart() {
      this.loading = true
      try {
        this.items = await getCart()
        this.loaded = true
      } finally {
        this.loading = false
      }
    },
    async addItem(skuId, quantity = 1) {
      await addCartItem({ skuId, quantity })
      await this.loadCart()
    },
    async updateQuantity(cartItemId, quantity) {
      await updateCartQuantity({ cartItemId, quantity })
      const item = this.items.find((row) => row.id === cartItemId)
      if (item) {
        item.quantity = quantity
      }
    },
    async updateSelected(cartItemId, selected) {
      await updateCartSelected({ cartItemId, selected })
      const item = this.items.find((row) => row.id === cartItemId)
      if (item) {
        item.selected = selected
      }
    },
    async selectAll(selected) {
      await updateAllCartSelected({ selected })
      await this.loadCart()
    },
    async removeItem(cartItemId) {
      await deleteCartItem(cartItemId)
      this.items = this.items.filter((item) => item.id !== cartItemId)
    },
    reset() {
      this.items = []
      this.loading = false
      this.loaded = false
    },
  },
})
