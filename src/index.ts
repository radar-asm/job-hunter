#!/usr/bin/env node
import { runCli } from './browser/commands/cli.js'

runCli(process.argv.slice(2));
