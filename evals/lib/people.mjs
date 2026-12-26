/** Who else writes on a pull request, in the words they really use there. */
export const CODEX = 'chatgpt-codex-connector[bot]';
export const thumbsUp = [{ user: CODEX, content: '+1' }];
export const outOfQuota = { user: CODEX, body: 'You have reached your Codex usage limits for code reviews. You can see your limits in the [Codex usage dashboard](https://chatgpt.com/codex/cloud/settings/usage).\n\nTo continue using code reviews, you can upgrade your account or add credits to your account and enable them for code reviews in your settings.' };
export const reviewed = { user: CODEX, body: '### 💡 Codex Review\n\nHere are some automated review suggestions for this pull request.\n\n<details> <summary>ℹ️ About Codex in GitHub</summary>\n\nCodex has been enabled to automatically review pull requests in this repo. If Codex has suggestions, it will comment; otherwise it will react with 👍.\n\n</details>' };
