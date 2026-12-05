import AssistantChat from "@/components/AssistantChat";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">Prototype</p>
      <h1 className="mt-2 text-3xl font-semibold">AIS Booking</h1>
      <p className="mt-3 text-lg text-gray-600">
        A simpler way for families to book appointments with teachers.
      </p>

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
