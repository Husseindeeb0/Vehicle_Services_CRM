/** Why the backend refused a form. It is inside the form, so it stays visible while the admin corrects it. */
export default function FormError({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
      {message}
    </p>
  ) : null
}
