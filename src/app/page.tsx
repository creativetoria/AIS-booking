import Link from "next/link";
import AssistantChat from "@/components/AssistantChat";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">Prototype</p>
      <h1 className="mt-2 text-3xl font-semibold">AIS Booking</h1>
      <p className="mt-3 text-lg text-gray-600">
        A simpler way for families to book appointments with teachers.
      </p>

      <section className="mt-10 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Try the demo</h2>
        <p className="mt-1 text-sm text-gray-600">
          A made-up school with made-up families. The school uploads one spreadsheet, each parent gets a
          personal link, ticks the teachers they want to see and says when they can come, and every
          meeting is booked in one go, with rooms.
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          <li>
            <Link href="/book/demo-emma" className="font-medium text-teal-700 underline">
              A parent&apos;s booking page
            </Link>
            <span className="text-gray-600"> · Emma, whose daughter Lily is in Year 9 (Lily&apos;s dad has his own link)</span>
          </li>
          <li>
            <Link href="/book/demo-ana" className="font-medium text-teal-700 underline">
              A parent with two children
            </Link>
            <span className="text-gray-600"> · Ana, with Oliver in Year 7 and Mia in Year 10</span>
          </li>
          <li>
            <Link href="/teacher/demo-hart" className="font-medium text-teal-700 underline">
              A teacher&apos;s list
            </Link>
            <span className="text-gray-600"> · who is coming to see Mr Hart, and when. On the night it shows who is with him now and who is next</span>
          </li>
          <li>
            <Link href="/signin" className="font-medium text-teal-700 underline">
              Pupil records (staff sign-in)
            </Link>
            <span className="text-gray-600">
              {" "}
              · sign in as a teacher to see your pupils&apos; files, allergies and notes, and add your own shared or
              private notes
            </span>
          </li>
          <li>
            <Link href="/office" className="font-medium text-teal-700 underline">
              The school office
            </Link>
            <span className="text-gray-600"> · choose which year groups the evening is for and email their families, edit pupils&apos; details, see a master list of every meeting (sign in as the office)</span>
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Ask the assistant</h2>
        <p className="mt-1 text-sm text-gray-600">
          Write in any language. It can&apos;t make bookings yet: this is here to check the AI is
          connected.
        </p>
        <div className="mt-4">
          <AssistantChat />
        </div>
      </section>

      <footer className="mt-16 border-t border-gray-200 pt-4 text-xs text-gray-500">
        Early, parent-led prototype. Not an official Altea International School service.
      </footer>
    </main>
  );
}
