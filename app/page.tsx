"use client";

import { useState } from "react";

const categories = {
  WhatsApp: [
    "Le plus nul à Undercover",
    "Le plus actif du groupe",
    "Le meilleur créateur de stickers",
    "Le meilleur ambianceur",
    "Le plus rapide à répondre",
    "Le plus grand absent",
    "Le plus grand dormeur du groupe",
    "Le plus souvent hors sujet",
    "Le plus grand harceleur du groupe",
    "Le membre qui met toujours l'ambiance",
  ],
  Prestigieuse: [
    "Personnalité de l'année",
    "Le membre le plus populaire",
    "Le plus sage",
    "Le plus respectueux",
    "Le meilleur conseiller",
    "Le membre le plus drôle",
    "Le plus généreux",
    "Le meilleur médiateur",
    "Le membre de l'année",
  ],
  "Relations et séduction": [
    "Le loveur de l'année",
    "Le célibataire le plus convoité",
    "Le cœur d'artichaut",
    "Le plus romantique",
    "Le plus mystérieux",
    "Le meilleur dragueur",
    "Le plus grand jaloux",
  ],
  Spéciales: [
    "Le clash de l'année",
    "La révélation de l'année",
    "Le comeback de l'année",
    "La disparition de l'année",
    "Le duo de l'année",
    "Le scandale de l'année",
    "La meilleure punchline de l'année",
    "Le membre le plus imprévisible",
  ],
};

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("WhatsApp");

  return (
    <main className="min-h-screen bg-[#080808] text-white">
      <header className="border-b border-[#b89545]/30 px-6 py-5 text-center">
        <p className="text-xs tracking-[0.5em] text-[#c9a85c]">
          LA GRANDE CÉRÉMONIE
        </p>
        <h1 className="mt-2 text-4xl font-black tracking-widest text-[#d7b76a]">
          SHOWTIME
        </h1>
        <p className="mt-1 text-sm tracking-[0.35em] text-gray-300">
          AWARDS
        </p>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-12 text-center">
        <p className="text-sm uppercase tracking-[0.3em] text-[#c9a85c]">
          Édition officielle
        </p>
        <h2 className="mt-5 text-3xl font-bold md:text-5xl">
          Les récompenses de l'année
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-gray-400">
          Célébrons les personnalités, les moments et les membres qui ont
          marqué cette année.
        </p>
        <div className="mt-8 inline-block rounded-full border border-[#c9a85c] px-7 py-3 text-sm font-semibold tracking-widest text-[#d7b76a]">
          BIENVENUE AUX SHOWTIME AWARDS
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-16">
        <h3 className="mb-6 text-center text-xl font-bold text-[#d7b76a]">
          LES CATÉGORIES
        </h3>

        <div className="mb-7 flex flex-wrap justify-center gap-2">
          {Object.keys(categories).map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                activeCategory === category
                  ? "border-[#d7b76a] bg-[#d7b76a] text-black"
                  : "border-[#8b713d] text-[#d7b76a]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {categories[activeCategory as keyof typeof categories].map(
            (category, index) => (
              <div
                key={category}
                className="rounded-xl border border-[#b89545]/30 bg-[#151515] p-5"
              >
                <span className="text-xs text-[#c9a85c]">
                  CATÉGORIE {String(index + 1).padStart(2, "0")}
                </span>
                <p className="mt-2 font-semibold">{category}</p>
              </div>
            )
          )}
        </div>
      </section>

      <footer className="border-t border-[#b89545]/30 px-5 py-7 text-center text-xs tracking-widest text-gray-500">
        SHOWTIME AWARDS — UNE CÉRÉMONIE, DES LÉGENDES
      </footer>
    </main>
  );
}
