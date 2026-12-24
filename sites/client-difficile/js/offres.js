// Le nom, l'adresse et les prix. Le site, l'application et le serveur lisent ce fichier : un prix se change ici, une seule fois.
export const MARQUE = { nom: 'Client Difficile', contact: 'https://wa.me/213558678038', studio: 'Bornz Studio', garde: 365 };

// controles : combien de contrôles automatiques complets ; agents : combien d'agents suivis chaque semaine
export const OFFRES = {
  complet: { nom: 'Contrôle complet', prix: 49, mois: false, controles: 2, agents: 0 },
  suivi: { nom: 'Suivi', prix: 39, mois: true, controles: 10, agents: 1 },
  agence: { nom: 'Agence', prix: 149, mois: true, controles: 60, agents: 10 },
};

// Les modèles proposés quand on colle les consignes d'un agent (identifiants OpenRouter).
export const MODELES_AGENT = [
  { id: 'openai/gpt-6-luna', nom: 'GPT-6 Luna' },
  { id: 'openai/gpt-6.2-sol', nom: 'GPT-6.2 Sol' },
  { id: 'anthropic/claude-haiku-5.5', nom: 'Claude Haiku 5.5' },
  { id: 'anthropic/claude-sonnet-5.6', nom: 'Claude Sonnet 5.6' },
  { id: 'google/gemini-3.8-flash', nom: 'Gemini 3.8 Flash' },
  { id: 'mistralai/mistral-5-flash', nom: 'Mistral 5 Flash' },
  { id: 'deepseek/deepseek-v4.1-flash', nom: 'DeepSeek V4.1 Flash' },
];
