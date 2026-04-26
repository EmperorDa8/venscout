<div align="center">
  <img width="1200" height="475" alt="VentureScout Banner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# VentureScout

**VentureScout** is an AI-powered investor companion and scouting platform designed to simplify local business discovery, evaluation, and outreach pipeline management.

Built for modern scouts and investors, it leverages geolocation to find local businesses and uses advanced AI to analyze potential investments, generate business ideas, and draft outreach contracts.

## Features

- **Local Business Discovery**: Find small businesses near you automatically using geolocation and Google Maps data.
- **AI Risk Analysis**: Utilize Gemini AI to retrieve on-demand risk analyses and summaries for potential investments.
- **AI Business Ideas**: Brainstorm and generate personalized business strategies.
- **Outreach & Pipeline Management**: Save promising leads to an organized pipeline and instantly draft smart outreach contracts.
- **User Dashboard**: Manage your investor profile and keep track of your saved leads seamlessly via Firebase authentication and Firestore.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion
- **Backend & Database**: Firebase (Auth, Firestore)
- **AI Integration**: Google Gemini API

## Run Locally

**Prerequisites:** Node.js (v18+)

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Create an environment file (`.env.local`) at the root of the project with your API keys:
   ```env
   VITE_GEMINI_API_KEY="your_gemini_api_key_here"
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## License

This project is licensed under the MIT License.
