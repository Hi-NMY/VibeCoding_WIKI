import { post, get } from '@/utils/http'

const api = {
  login: '/middle/login',
}

const loginApi = async (data) => post(api.login, data)

export { loginApi }
