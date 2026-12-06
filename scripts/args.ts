// Tiny --flag value parser for the admin scripts.
export function parseArgs(argv: string[]): { positional: string[]; flags: Record<string, string | true> } {
  const positional: string[] = [];
  const flags: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[a.slice(2)] = next;
        i++;
      } else flags[a.slice(2)] = true;
    } else positional.push(a);
  }
  return { positional, flags };
}

export function need(flags: Record<string, string | true>, name: string): string {
  const v = flags[name];
  if (typeof v !== "string") {
    console.error(`Missing --${name}`);
    process.exit(1);
  }
  return v;
}
