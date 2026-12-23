const SHORTCUTS = {
  nohello: {
    title: 'No Hello',
    description: "Please don't just say hello in chat.",
    text: "Please don't just say hello in chat! It's better to just ask your question directly.\n\nMore info: https://nohello.net/en/",
  },
  xy: {
    title: 'XY Problem',
    description: 'What is the XY problem?',
    text: '<b>XY problem</b> (https://xyproblem.info/)!\n\nPlease provide:\n• A clear description of your problem\n• What you already tried\n• Any logs or error messages\n• Additional relevant information',
  },
  anyone: {
    title: "Don't ask to ask",
    description: 'Just ask your question directly.',
    text: "Don't ask to ask, just ask! Mentioning that you have a question without actually asking it often leads to delays.\n\nMore info: https://dontasktoask.com/",
  },
  rtfm: {
    title: 'RTFM',
    description: 'Read The F***ing Manual.',
    text: '<b>RTFM: Read The F***ing Manual!</b>\n\nMost questions are already answered in the official documentation. Please take a look at it before asking.\n\nDocumentation: https://pytgcalls.github.io/',
  },
  paste: {
    title: 'Use a Pastebin',
    description: 'Avoid sending large blocks of code or logs in chat.',
    text: 'Please use a pastebin service for long code snippets or logs to keep the chat clean.\n\nSuggested services:\n• https://paste.rs/\n• https://batbin.me/\n• https://pastebin.com/',
  },
  error: {
    title: 'Reporting Errors',
    description: 'How to report an error effectively.',
    text: 'When reporting an error, please provide:\n• The <b>full</b> error message/traceback\n• The <b>Code</b> you run\n• Your <b>environment</b> (OS, Python version, etc.)',
  },
  best: {
    title: "What is the 'best'?",
    description: "There is no 'best'.",
    text: "There is no 'best' tool or distribution. There are only tools that are better suited for specific tasks or preferences. Choose what fits your needs!",
  },
  pp: {
    title: 'Personal Preference',
    description: "It's all about personal preference.",
    text: 'This often comes down to <b>Personal Preference</b>. There is no right or wrong answer; it depends on what you prefer and what works for you.',
  },
  gdb: {
    title: 'Crash Analysis',
    description: 'How to capture a backtrace using GDB.',
    text: 'Hi,\nIt looks like your program is crashing or encountering unexpected behavior.\n\nTo help diagnose the issue, please capture a backtrace using GDB:\n<pre><code class="language-bash">gdb -q -iex "set confirm off" \\\n      -iex "set pagination off" \\\n      -iex "handle SIGPIPE pass nostop noprint" \\\n      -iex "handle SIGINT pass nostop noprint" \\\n      -iex "set logging enabled on" \\\n      -iex "set debuginfod enabled on" \\\n      -ex run --args python3 YOUR_SCRIPT.py</code></pre>\n\nAfter the crash occurs, type:\n<code>bt</code>\n\nThen upload the full output to a paste service such as PasteBin (https://pastebin.com/) or BatBin (https://batbin.me/),\nand share the link here so others can help analyze it.',
  },
  wrong: {
    title: 'Wrong Package',
    description: 'Fix for installing the wrong package.',
    text: 'It seems you have installed the wrong package. Please run the following command to fix it:\n\n<code>pip uninstall pytgcalls && pip install py-tgcalls --force-reinstall</code>',
  },
  lib: {
    title: 'Library Links',
    description: 'Links to our libraries and documentation.',
    text: 'Find more about our libraries:\n• https://github.com/pytgcalls/pytgcalls\n• https://github.com/pytgcalls/ntgcalls\n\nDocs:\n• https://pytgcalls.github.io',
  },
  ntgcalls: {
    title: 'NTgCalls Required',
    description: 'Install ntgcalls properly.',
    text: '<b>NTgCalls is required.</b>\n\nPlease install it properly:\n\n<code>pip install ntgcalls</code>\n\nIf already installed, try reinstalling:\n<code>pip install -U --force-reinstall ntgcalls</code>',
  },
  pytgcallsinstall: {
    title: 'PyTgCalls Install',
    description: 'Install PyTgCalls correctly.',
    text: 'Install PyTgCalls using:\n\n<code>pip install py-tgcalls</code>\n\nDo NOT install <code>pytgcalls</code> (wrong package).',
  },
  ffmpeg: {
    title: 'FFmpeg Required',
    description: 'FFmpeg must be installed.',
    text: '<b>FFmpeg is required</b> for PyTgCalls.\n\nUbuntu/Debian:\n<code>sudo apt install ffmpeg</code>\n\nArch:\n<code>sudo pacman -S ffmpeg</code>\n\nMac:\n<code>brew install ffmpeg</code>',
  },
  updatecalls: {
    title: 'Update Calls Libraries',
    description: 'Update both libs.',
    text: 'Update both libraries:\n\n<code>pip install -U py-tgcalls ntgcalls</code>',
  },
  outdated: {
    title: 'Outdated Library',
    description: 'Library too old.',
    text: 'Your PyTgCalls/NTgCalls version is outdated.\n\nUpdate using:\n<code>pip install -U py-tgcalls ntgcalls</code>',
  },
  docs: {
    title: 'Documentation',
    description: 'Official docs links.',
    text: 'Documentation:\n• https://pytgcalls.github.io\n\nRepositories:\n• https://github.com/pytgcalls/pytgcalls\n• https://github.com/pytgcalls/ntgcalls',
  },
  howtoask: {
    title: 'How to Ask',
    description: 'Guidelines for asking questions effectively.',
    text: 'Please follow the guidelines on how to ask questions: https://stackoverflow.com/help/how-to-ask',
  },
  mcve: {
    title: 'Minimal Reproducible Example',
    description: 'Provide a minimal reproducible example.',
    text: 'Please provide a <b>Minimal, Complete, and Verifiable example</b> (MCVE) that demonstrates your issue.\n\nMore info: https://stackoverflow.com/help/minimal-reproducible-example',
  },
};

export function shortcutResults(query) {
  const q = (query ?? '').trim().toLowerCase();
  if (!q) return [];

  const keys = Object.keys(SHORTCUTS)
    .filter((key) => key.includes(q))
    .sort();

  return keys.map((key) => {
    const s = SHORTCUTS[key];
    return {
      type: 'article',
      id: `shortcut_${key}`,
      title: `📑 ${s.title}`,
      description: s.description,
      input_message_content: {
        message_text: s.text,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
      },
    };
  });
}
