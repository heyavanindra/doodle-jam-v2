'use client';

import { Link } from 'next-view-transitions';
import { ArrowRight, Clock, Paintbrush, Plus, Sparkles } from 'lucide-react';
import { Navbar } from '@/components/navbar';

export default function DashboardPage() {
  const newRoomId = Math.random().toString(36).substring(2, 9);

  return (
    <div className="bg-background text-foreground min-h-screen">
      <Navbar />
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
        {/* Welcome Section */}
        <div className="flex flex-col items-start justify-between gap-4 border-b-2 border-black pb-8 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">
              Your Doodle Jam Workspace
            </h1>
            <p className="mt-2 text-base font-medium text-neutral-700">
              Create, sketch, and collaborate on infinite hand-drawn boards.
            </p>
          </div>

          <Link href={`/room/${newRoomId}`}>
            <button className="bg-main flex cursor-pointer items-center gap-2 rounded-full border-3 border-black px-6 py-3 text-base font-black text-black shadow-[4px_4px_0px_0px_#000] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#000]">
              <Plus className="h-5 w-5" />
              <span>New Board</span>
            </button>
          </Link>
        </div>

        {/* Board Cards */}
        <div className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Clock className="h-5 w-5 text-neutral-700" />
            <span>Quick Start Boards</span>
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                slug: 'architecture-diagram',
                title: 'Architecture & System Design',
                description: 'Flowcharts, microservices, and network topologies.',
                color: '#A5D8FF',
              },
              {
                slug: 'wireframe-sprint',
                title: 'Product Wireframes & UI Ideas',
                description: 'Low-fidelity mockups, user flows, and wireframes.',
                color: '#B2F2BB',
              },
              {
                slug: 'brainstorming-jam',
                title: 'Team Brainstorming Session',
                description: 'Sticky notes, sketches, and rapid diagramming.',
                color: '#FFEC99',
              },
            ].map((board) => (
              <Link key={board.slug} href={`/room/${board.slug}`} className="group">
                <div
                  style={{ backgroundColor: board.color }}
                  className="flex h-48 cursor-pointer flex-col justify-between rounded-3xl border-3 border-black p-6 shadow-[5px_5px_0px_0px_#000] transition-all group-hover:translate-x-[2px] group-hover:translate-y-[2px] group-hover:shadow-[3px_3px_0px_0px_#000]"
                >
                  <div>
                    <h3 className="text-lg font-black text-black group-hover:underline">
                      {board.title}
                    </h3>
                    <p className="mt-2 text-xs font-semibold text-neutral-800">
                      {board.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t-2 border-black/20 pt-3 text-xs font-bold text-neutral-900">
                    <span className="font-mono">/room/{board.slug}</span>
                    <span className="flex items-center gap-1 transition-transform group-hover:translate-x-1">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
