import { writable } from "svelte/store";
import { auth } from "$lib/firebase.client";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";

export const authStore = writable ({
    isLoading:  true,
    currentUser: null
})

export const authHandlers = {
    login: async(email, password) => {
        await signInWithEmailAndPassword(auth, email, password)
    },

    logout: async () => {
        await signOut (auth)
    }
}