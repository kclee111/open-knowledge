import { describe, expect, test } from 'bun:test';
import { resolveShellForPlatform, shellArgsForPlatform } from './pty-host.ts';

describe('pty-host shell resolution', () => {
  test('uses pwsh.exe on Windows instead of ComSpec', () => {
    expect(resolveShellForPlatform({ ComSpec: 'C:\\Windows\\System32\\cmd.exe' }, 'win32')).toBe(
      'pwsh.exe',
    );
  });

  test('falls back to pwsh.exe on Windows when ComSpec is absent', () => {
    expect(resolveShellForPlatform({}, 'win32')).toBe('pwsh.exe');
  });

  test('uses SHELL or zsh on POSIX platforms', () => {
    expect(resolveShellForPlatform({ SHELL: '/bin/bash' }, 'darwin')).toBe('/bin/bash');
    expect(resolveShellForPlatform({}, 'darwin')).toBe('/bin/zsh');
  });

  test('does not pass POSIX login-shell flags to Windows shells', () => {
    expect(shellArgsForPlatform('win32')).toEqual([]);
    expect(shellArgsForPlatform('darwin')).toEqual(['-l', '-i']);
  });
});
