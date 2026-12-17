export default function Footer() {
  return (
    <footer className="p-4 text-center text-xs text-gray-500">
      Data from the{' '}
      <a
        href="https://www.data.gov.in"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-gray-700"
      >
        Open Government Data Platform India
      </a>
      . AI-written answers can be wrong, so check the linked sources.
    </footer>
  );
}
