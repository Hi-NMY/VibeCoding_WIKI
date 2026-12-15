const createInitialState = () => ({
  search: '',
  businessType: '',
  framework: '',
  previewSide: '',
  scrollY: 0,
  returnSlug: '',
  hasEnteredCatalog: false,
})

let state = createInitialState()

export function readCatalogMemory() {
  return { ...state }
}

export function rememberCatalogState(patch) {
  state = { ...state, ...patch }
  return { ...state }
}

export function resetCatalogMemory() {
  state = createInitialState()
}
