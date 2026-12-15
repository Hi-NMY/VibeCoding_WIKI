import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  getAccountProfile,
  updateAccountProfile,
} from '@/api/account/profile'
import {
  createAddress,
  deleteAddress,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from '@/api/account/addresses'
import {
  createPet,
  deletePet,
  getPets,
  setCurrentPet,
  updatePet,
} from '@/api/account/pets'
import { useAuthStore } from '@/store/modules/auth'
import { readAuthSession, writeAuthSession } from '@/utils/auth'

export const useAccountStore = defineStore('account', () => {
  const authStore = useAuthStore()
  const profile = ref(null)
  const addresses = ref([])
  const pets = ref([])
  const profileLoading = ref(false)
  const addressLoading = ref(false)
  const petLoading = ref(false)
  const currentPet = computed(
    () => pets.value.find((pet) => pet.isCurrent) || null,
  )
  const defaultAddress = computed(
    () => addresses.value.find((address) => address.isDefault) || null,
  )

  async function loadProfile() {
    profileLoading.value = true
    try {
      profile.value = await getAccountProfile()
      syncAuthProfile()
      return profile.value
    } finally {
      profileLoading.value = false
    }
  }

  async function saveProfile(payload) {
    profile.value = await updateAccountProfile(payload)
    syncAuthProfile()
    return profile.value
  }

  async function loadAddresses() {
    addressLoading.value = true
    try {
      addresses.value = await getAddresses()
      return addresses.value
    } finally {
      addressLoading.value = false
    }
  }

  async function addAddress(payload) {
    const address = await createAddress(payload)
    await loadAddresses()
    return address
  }

  async function editAddress(addressId, payload) {
    const address = await updateAddress(addressId, payload)
    await loadAddresses()
    return address
  }

  async function makeDefaultAddress(addressId) {
    await setDefaultAddress(addressId)
    await loadAddresses()
  }

  async function removeAddress(addressId) {
    await deleteAddress(addressId)
    await loadAddresses()
  }

  async function loadPets() {
    petLoading.value = true
    try {
      pets.value = await getPets()
      return pets.value
    } finally {
      petLoading.value = false
    }
  }

  async function addPet(payload) {
    const pet = await createPet(payload)
    await Promise.all([loadPets(), loadProfile()])
    return pet
  }

  async function editPet(petId, payload) {
    const pet = await updatePet(petId, payload)
    await loadPets()
    return pet
  }

  async function makeCurrentPet(petId) {
    await setCurrentPet(petId)
    await Promise.all([loadPets(), loadProfile()])
  }

  async function removePet(petId) {
    await deletePet(petId)
    await Promise.all([loadPets(), loadProfile()])
  }

  function syncAuthProfile() {
    if (!profile.value) return
    const patch = {
      id: profile.value.id,
      identityNo: profile.value.userNo,
      username: profile.value.username,
      nickname: profile.value.nickname,
    }
    const stored = readAuthSession()
    if (stored) {
      writeAuthSession({
        ...stored,
        profile: {
          ...(stored.profile || {}),
          ...patch,
        },
      })
    }
    authStore.patchProfile(patch)
  }

  return {
    profile,
    addresses,
    pets,
    profileLoading,
    addressLoading,
    petLoading,
    currentPet,
    defaultAddress,
    loadProfile,
    saveProfile,
    loadAddresses,
    addAddress,
    editAddress,
    makeDefaultAddress,
    removeAddress,
    loadPets,
    addPet,
    editPet,
    makeCurrentPet,
    removePet,
  }
})
