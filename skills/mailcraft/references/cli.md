# MailCraft command line (mailcraft-cli)

Run these through CraftKit with `craft_cli {app: "mailcraft", args: [...]}`. Relative paths resolve in the primary folder.

## Overview

```text
mailcraft-cli — MailCraft from the command line

USAGE:
  mailcraft-cli info <mailbox>                  accounts and counts (JSON)
  mailcraft-cli folders <mailbox>               the folder tree with counts (JSON)
  mailcraft-cli list <mailbox> [--folder FOLDER] [--query Q] [--limit N]
                                                messages, newest first (JSON); FOLDER is an id,
                                                a kind (inbox, sent, drafts, deleted, junk,
                                                archive, outbox) in any language of the mailbox,
                                                or a path such as Inbox/Projects
  mailcraft-cli show <mailbox> <id>             one message in full (JSON)
  mailcraft-cli import <mailbox> <file>... [--folder FOLDER]
                                                bring .eml, .mbox, .ics and .vcf files into a
                                                mailbox (made if it doesn't exist) and save it
  mailcraft-cli import-pst <mailbox> <file.pst> [--dry-run] [--under PATH]
                                                the mail, contacts, calendar, tasks, notes and
                                                journal of a .pst file;
                                                mail into a new folder named after the file on this
                                                computer (or under the local folder PATH),
                                                contacts into the computer's contacts, each marked
                                                as imported from the file; the
                                                file's password, when it has one, is read from
                                                MAILCRAFT_PST_PASSWORD. Prints the import report
                                                (JSON) and saves the mailbox (not with --dry-run);
                                                a second import skips what is already there
  mailcraft-cli export <mailbox> <out> [--folder FOLDER] [--id N]
                                                by extension: .mbox (a folder), .eml (message --id),
                                                .ics (the calendar), .vcf (the contacts),
                                                .mailcraft (everything, in one file)
  mailcraft-cli convert <in> <out>              between .mailcraft, .eml, .mbox, .ics and .vcf
  mailcraft-cli run [--file F | --sample] --cmd 'id={json}' [--cmd ...] [--save OUT] [--print]
                                                run commands headlessly, then save
  mailcraft-cli sync <mailbox> [--account EMAIL]
                                                Send/Receive with the account's mail server; the
                                                password is read from MAILCRAFT_PASSWORD. An account
                                                that signs in on its provider's page prints the
                                                page to open (application id: MAILCRAFT_MS_CLIENT_ID),
                                                or takes a token from MAILCRAFT_ACCESS_TOKEN
  mailcraft-cli detect <address> [--offline]    the mail servers and sign-in an address usually
                                                takes; for a domain it doesn't know it asks the
                                                DNS who takes the domain's mail (only the domain
                                                is sent)
  mailcraft-cli commands [--json]               list every command
  mailcraft-cli parity [--markdown]             feature-catalog parity
  mailcraft-cli mcp [--connect HOST:PORT | --file F | --sample] [--files DIR] [--allow CLASS,...]
                                                MCP server on stdio (headless, or bridged to the app).
                                                Agents get only what the owner allows: files only
                                                inside --files DIR; sending, deleting permanently,
                                                accounts, the mailbox file and options are asked
                                                about in the app (bridged) or refused (headless),
                                                unless allowed with --allow send, delete, accounts,
                                                mailbox, settings or input (clicking and typing).
                                                Leaving or throwing away what the owner is writing
                                                or changing is asked about in the app every time
                                                (with input, the agent clicks as the owner does)
  mailcraft-cli --version
```
