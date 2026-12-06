export const routes = {
  login: "/login",
  signup: "/signup",
  characters: "/characters",
  newCharacter: "/characters/new",
  character: (id: string) => `/characters/${id}`,
  manage: (id: string) => `/characters/${id}/manage`,
  edit: (id: string) => `/characters/${id}/edit`,
  editDone: (id: string) => `/characters/${id}/edit/done`,
  chat: (id: string) => `/characters/${id}/chat`,
} as const;
