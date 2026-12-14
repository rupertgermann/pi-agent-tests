// Pi's built-in tools also accept absolute paths outside the working directory.
export default function guard(pi) {
  pi.on('tool_call', ({ toolName, input }) => {
    if (!['read', 'edit'].includes(toolName) || !['sum.js', './sum.js'].includes(input.path)) {
      return { block: true, reason: 'Only read and edit on sum.js are allowed.' };
    }
  });
}
