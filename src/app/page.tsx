
"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import {
  SignInButton,
  SignUpButton,
  Show,
  UserButton,
} from "@clerk/nextjs";
import { api } from "../../convex/_generated/api";

const categories = [
  "All tools",
  "Power Tools",
  "Hand Tools",
  "Garden Tools",
  "Cleaning Equipment",
  "Kitchen Equipment",
  "Electronics",
  "Other",
];

const categoryImages: Record<string, string> = {
  "Power Tools":
    "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=900&q=85",
  "Hand Tools":
    "https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=900&q=85",
  "Garden Tools":
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=900&q=85",
  "Cleaning Equipment":
    "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=900&q=85",
  "Kitchen Equipment":
    "https://images.unsplash.com/photo-1556911220-bff31c812dba?w=900&q=85",
  Electronics:
    "https://images.unsplash.com/photo-1518770660439-4636190af475?w=900&q=85",
  Other:
    "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=900&q=85",
};

const categoryNumbers: Record<string, string> = {
  "Power Tools": "01",
  "Hand Tools": "02",
  "Garden Tools": "03",
  "Cleaning Equipment": "04",
  "Kitchen Equipment": "05",
  Electronics: "06",
  Other: "07",
};

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("All tools");

  const tools = useQuery(api.tools.listAvailable, {});

  const filteredTools =
    tools?.filter(
      (tool) =>
        activeCategory === "All tools" ||
        tool.category === activeCategory
    ) ?? [];

  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f2e9] text-[#20271f]">
      {/* Navigation */}
      <header className="relative z-20 border-b border-[#20271f]/10">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="group flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ed633d] text-xl font-black text-white transition-transform group-hover:rotate-12">
              l
            </span>
            <span className="text-[22px] font-bold tracking-[-1px]">
              lendloop<span className="text-[#ed633d]">.</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-9 text-[13px] font-semibold md:flex">
            <a href="#how-it-works" className="transition hover:text-[#ed633d]">
              How it works
            </a>
            <a href="#browse" className="transition hover:text-[#ed633d]">
              Explore the shed
            </a>
            <a href="#our-belief" className="transition hover:text-[#ed633d]">
              Our belief
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button className="hidden px-3 py-2 text-sm font-semibold transition hover:text-[#ed633d] sm:block">
                  Sign in
                </button>
              </SignInButton>

              <SignUpButton mode="modal">
                <button className="rounded-full bg-[#20271f] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#ed633d]">
                  Join the neighbourhood
                </button>
              </SignUpButton>
            </Show>

            <Show when="signed-in">
              <a
                href="#browse"
                className="hidden text-sm font-semibold sm:block"
              >
                Explore tools
              </a>

              <a
                href="/dashboard"
                className="rounded-full bg-[#ed633d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d9502c] sm:bg-transparent sm:px-3 sm:py-2 sm:text-sm sm:text-[#ed633d]"
              >
                My workspace
              </a>

              <UserButton />
            </Show>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative z-10">
            <div className="mb-8 flex items-center gap-3">
              <span className="h-px w-10 bg-[#ed633d]" />
              <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#ed633d]">
                A little more neighbourly
              </p>
            </div>

            <h1 className="max-w-[780px] text-[clamp(3.3rem,6.5vw,6.2rem)] font-bold leading-[0.94] tracking-[-0.065em]">
              Good things
              <br />
              <span className="font-serif font-medium italic tracking-[-0.065em] text-[#ed633d]">
                are meant
              </span>
              <br />
              to be shared<span className="text-[#ed633d]">.</span>
            </h1>

            <div className="mt-9 grid max-w-xl gap-7 sm:grid-cols-[1fr_auto] sm:items-end">
              <p className="max-w-sm text-[15px] leading-7 text-[#62695e]">
                That drill gathering dust in your garage? Someone down the
                street could really use it. Borrow a little. Share a little.
                Get more out of what we already have.
              </p>

              <div className="flex flex-col gap-3">
                <Show when="signed-out">
                  <SignUpButton mode="modal">
                    <button className="whitespace-nowrap rounded-full bg-[#ed633d] px-7 py-4 text-sm font-semibold text-white shadow-[0_8px_25px_rgba(237,99,61,0.2)] transition hover:-translate-y-1 hover:bg-[#d9502c]">
                      Find your next borrow
                    </button>
                  </SignUpButton>
                </Show>

                <Show when="signed-in">
                  <a
                    href="#browse"
                    className="whitespace-nowrap rounded-full bg-[#ed633d] px-7 py-4 text-center text-sm font-semibold text-white shadow-[0_8px_25px_rgba(237,99,61,0.2)] transition hover:-translate-y-1 hover:bg-[#d9502c]"
                  >
                    Find your next borrow
                  </a>
                </Show>

                <a
                  href="#how-it-works"
                  className="text-center text-xs font-semibold text-[#62695e] underline decoration-[#ed633d] underline-offset-4"
                >
                  See how sharing works
                </a>
              </div>
            </div>

            <div className="mt-14 flex items-center gap-4 border-t border-[#20271f]/15 pt-6">
              <div className="flex -space-x-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#f5f2e9] bg-[#d9a78b] text-xs">J</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#f5f2e9] bg-[#b8c5a6] text-xs">M</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#f5f2e9] bg-[#d6c0a0] text-xs">A</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#f5f2e9] bg-[#e9d5ca] text-xs">+</div>
              </div>
              <p className="text-xs leading-5 text-[#62695e]">
                <strong className="font-semibold text-[#20271f]">
                  A better kind of ownership.
                </strong>
                <br />
                Built around people, not things.
              </p>
            </div>
          </div>

          {/* Hero photography */}
          <div className="relative mx-auto w-full max-w-[650px] lg:ml-auto">
            <div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-[#e8a17e] md:-right-8 md:-top-8" />

            <div className="relative h-[440px] overflow-hidden rounded-t-[48%] rounded-b-[1.5rem] md:h-[590px]">
              <img
                src="https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=1400&q=90"
                alt="A green garden filled with plants and growing things"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#17251b]/60 via-transparent to-transparent" />

              <div className="absolute bottom-8 left-7 right-7 text-white md:bottom-12 md:left-10">
                <p className="text-[10px] font-semibold uppercase tracking-[3px] text-white/75">
                  The LendLoop way
                </p>
                <p className="mt-3 max-w-sm font-serif text-3xl italic leading-tight md:text-4xl">
                  More doing. Less buying. Better together.
                </p>
              </div>
            </div>

            <div className="absolute -bottom-7 -left-4 max-w-[220px] rotate-[-4deg] bg-[#f2c66d] p-5 shadow-xl md:-left-12 md:p-6">
              <p className="font-serif text-lg italic leading-tight">
                "Why buy it when your neighbour has one?"
              </p>
              <p className="mt-3 text-[9px] font-bold uppercase tracking-[2px]">
                A LendLoop kind of thought
              </p>
            </div>

            <div className="absolute right-0 top-8 hidden rotate-6 rounded-full border border-white/70 bg-[#f5f2e9] px-5 py-3 text-[10px] font-bold uppercase tracking-[2px] shadow-lg sm:block">
              Borrow. Return. Repeat.
            </div>
          </div>
        </div>
      </section>

      {/* Scrolling statement */}
      <div className="overflow-hidden bg-[#20271f] py-5 text-[#f5f2e9]">
        <div className="flex min-w-max animate-[marquee_35s_linear_infinite] items-center gap-9 whitespace-nowrap">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-9">
              <span className="font-serif text-2xl italic">Own less.</span>
              <span className="text-[#ed633d]">✳</span>
              <span className="font-serif text-2xl italic">Live more.</span>
              <span className="text-[#ed633d]">✳</span>
              <span className="font-serif text-2xl italic">Share what matters.</span>
              <span className="text-[#ed633d]">✳</span>
            </div>
          ))}
        </div>
      </div>

      {/* Browse */}
      <section id="browse" className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#ed633d]">
              The neighbourhood shed
            </p>
            <h2 className="mt-4 max-w-2xl text-4xl font-bold leading-[1.02] tracking-[-0.055em] md:text-6xl">
              Someone's got
              <br />
              <span className="font-serif font-medium italic text-[#ed633d]">
                what you need.
              </span>
            </h2>
          </div>

          <p className="max-w-xs text-sm leading-7 text-[#62695e]">
            A little collection of useful things, shared by people around
            you. Take a look. You might find exactly what you’ve been looking
            for.
          </p>
        </div>

        {/* Category filters */}
        <div className="mt-12 flex gap-2 overflow-x-auto pb-4">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 rounded-full border px-5 py-3 text-xs font-semibold transition ${
                activeCategory === category
                  ? "border-[#20271f] bg-[#20271f] text-white"
                  : "border-[#20271f]/20 bg-transparent text-[#62695e] hover:border-[#ed633d] hover:text-[#ed633d]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Tool cards */}
        {tools === undefined ? (
          <div className="mt-8 rounded-3xl border border-[#20271f]/10 p-16 text-center text-sm text-[#62695e]">
            Finding the good stuff...
          </div>
        ) : filteredTools.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-[#20271f]/20 bg-[#eeebe2] px-6 py-20 text-center">
            <p className="font-serif text-4xl italic text-[#ed633d]">
              Nothing here. Yet.
            </p>
            <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#62695e]">
              {tools.length === 0
                ? "The shed is still waiting for its first listings. Have something useful to share? You could be the first."
                : "No tools in this category just yet. Try another category and see what's around."}
            </p>

            {tools.length === 0 && (
              <Show when="signed-out">
                <SignUpButton mode="modal">
                  <button className="mt-7 rounded-full bg-[#ed633d] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#d9502c]">
                    Be the first to share
                  </button>
                </SignUpButton>
              </Show>
            )}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => (
              <article
                key={tool._id}
                className="group overflow-hidden rounded-[1.5rem] border border-[#20271f]/10 bg-[#fbfaf6] transition duration-300 hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(32,39,31,0.10)]"
              >
                <div className="relative h-[250px] overflow-hidden bg-[#e5e1d7]">
                  <img
                    src={categoryImages[tool.category] || categoryImages.Other}
                    alt={`${tool.category} available to borrow`}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute left-5 top-5 rounded-full bg-[#f5f2e9] px-4 py-2 text-[9px] font-bold uppercase tracking-[2px]">
                    {categoryNumbers[tool.category] || "08"} / {tool.category}
                  </div>
                </div>

                <div className="p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#ed633d]">
                    Shared with the community
                  </p>
                  <h3 className="mt-3 text-xl font-bold tracking-[-0.5px]">
                    {tool.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#777c72]">
                    {tool.category}
                  </p>

                  <div className="mt-6 border-t border-[#20271f]/10 pt-5">
                    <Show when="signed-out">
                      <SignInButton mode="modal">
                        <button className="flex w-full items-center justify-between text-left text-sm font-semibold transition hover:text-[#ed633d]">
                          Ask to borrow
                        </button>
                      </SignInButton>
                    </Show>

                    <Show when="signed-in">
                      <p className="text-sm font-semibold">
                        Ready to borrow?
                      </p>
                      <p className="mt-2 text-xs text-[#777c72]">
                        Borrowing requests will be available in your member
                        workspace.
                      </p>
                    </Show>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Philosophy */}
      <section id="our-belief" className="bg-[#dce4d3]">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:grid-cols-2 md:items-center md:px-10 md:py-32">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#ed633d]">
              A small change, a big difference
            </p>
            <h2 className="mt-6 text-4xl font-bold leading-[1.04] tracking-[-0.055em] md:text-6xl">
              We don’t need
              <br />
              more stuff.
              <br />
              <span className="font-serif font-medium italic text-[#ed633d]">
                We need each other.
              </span>
            </h2>
          </div>

          <div className="max-w-lg">
            <p className="text-lg leading-9 text-[#465044]">
              Somewhere nearby, there's a ladder that hasn't moved in six
              months. A pressure washer used once last summer. A set of tools
              waiting for their next little adventure.
            </p>
            <p className="mt-6 text-lg leading-9 text-[#465044]">
              LendLoop is about making better use of what we already have —
              and making it a little easier to know the people around us.
            </p>
            <div className="mt-9 inline-flex items-center gap-3 border-b-2 border-[#ed633d] pb-2 font-serif text-2xl italic">
              That's a good thing to share.
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#ed633d]">
            No complicated business
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-[-0.045em] md:text-5xl">
            Three steps. That's it.
          </h2>
        </div>

        <div className="mt-16 grid gap-10 md:grid-cols-3">
          {[
            {
              number: "01",
              title: "Find your thing.",
              description:
                "Browse the community shed. Find a tool that makes your next project a little easier.",
              symbol: "⌕",
            },
            {
              number: "02",
              title: "Ask a neighbour.",
              description:
                "Choose your dates and send a borrowing request. The owner gets to approve it.",
              symbol: "↗",
            },
            {
              number: "03",
              title: "Make it happen.",
              description:
                "Borrow it, put it to good use, and return it when you're done. Simple.",
              symbol: "✳",
            },
          ].map((step) => (
            <div key={step.number} className="border-t border-[#20271f]/20 pt-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-[2px] text-[#ed633d]">
                  STEP {step.number}
                </span>
                <span className="font-serif text-4xl text-[#ed633d]">
                  {step.symbol}
                </span>
              </div>
              <h3 className="mt-8 text-xl font-bold tracking-[-0.5px]">
                {step.title}
              </h3>
              <p className="mt-4 max-w-sm text-sm leading-7 text-[#777c72]">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing call to action */}
      <section className="px-5 pb-20 md:px-10">
        <div className="mx-auto max-w-[1440px] overflow-hidden rounded-[2rem] bg-[#ed633d] px-7 py-16 text-center text-white md:px-16 md:py-24">
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-white/75">
            Your neighbourhood is full of possibilities
          </p>
          <h2 className="mx-auto mt-6 max-w-3xl font-serif text-4xl italic leading-[1.05] tracking-[-1px] md:text-6xl">
            The best things aren't always the things we own.
          </h2>

          <Show when="signed-out">
            <SignUpButton mode="modal">
              <button className="mt-10 rounded-full bg-[#20271f] px-8 py-4 text-sm font-semibold text-white transition hover:-translate-y-1 hover:bg-white hover:text-[#20271f]">
                Come be part of it
              </button>
            </SignUpButton>
          </Show>

          <Show when="signed-in">
            <a
              href="#browse"
              className="mt-10 inline-block rounded-full bg-[#20271f] px-8 py-4 text-sm font-semibold text-white transition hover:-translate-y-1 hover:bg-white hover:text-[#20271f]"
            >
              Explore the shed
            </a>
          </Show>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#20271f]/15">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 px-5 py-9 md:flex-row md:items-center md:px-10">
          <Link href="/" className="text-2xl font-bold tracking-[-1px]">
            lendloop<span className="text-[#ed633d]">.</span>
          </Link>

          <p className="text-sm text-[#777c72]">
            Made for neighbours. Built for sharing.
          </p>

          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#777c72]">
            © 2026 LendLoop
          </p>
        </div>
      </footer>

      <style jsx global>{`
        @keyframes marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }

        html {
          scroll-behavior: smooth;
        }

        ::selection {
          background: #ed633d;
          color: white;
        }
      `}</style>
    </main>
  );
}
