import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
    state: () => ({
        title: '',
        showBack: false,
        isDropdownOpen: false,
        activeMenu: 'home',
    }),
    getters: {
        // Example: uppercase title
        upperTitle: (state) => state.title.toUpperCase(),
    },
    actions: {
        setTitle(newTitle) {
            if (newTitle.length > 21) {
                this.title = newTitle.slice(0, 21) + '...'
            } else {
                this.title = newTitle
            }
        },
        setShowBack(show) {
            this.showBack = show
        },
        toggleDropdown() {
            this.isDropdownOpen = !this.isDropdownOpen
        },
        setActiveMenu(menu) {
            this.activeMenu = menu
        },
    },
})
