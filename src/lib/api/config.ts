// Les variables EXPO_PUBLIC_* sont remplacées par leur valeur au moment du bundle.
// Elles finissent donc dans l'appli : n'y mets jamais de secret.
const url = process.env.EXPO_PUBLIC_API_URL;

if (!url) {
  throw new Error('EXPO_PUBLIC_API_URL manquant : copie .env.example en .env.local et relance Metro.');
}

/** URL de base de l'API, sans slash final (ex. http://192.168.1.131:8080/api). */
export const API_URL = url.replace(/\/$/, '');
