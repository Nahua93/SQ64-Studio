#!/usr/bin/env python3
"""Build the portable SQ64 Studio 0.2.9 Windows x64 executable.
SPDX-License-Identifier: GPL-3.0-only
"""
from pathlib import Path
import argparse
import os
import shutil
import struct
import subprocess
import sys

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
BUILD = ROOT / 'build'
DIST = ROOT / 'dist'

def run(*args):
    subprocess.run([str(a) for a in args], cwd=BUILD, check=True)

def generate_html_header():
    data = (ROOT / 'app/index.html').read_bytes()
    lines = ['static const unsigned char embedded_html[]={']
    for i in range(0, len(data), 24):
        lines.append(','.join(str(n) for n in data[i:i+24]) + ',')
    lines += ['};', 'static const size_t embedded_html_size=sizeof(embedded_html);']
    (BUILD / 'embedded_html.h').write_text('\n'.join(lines) + '\n', encoding='utf8')

def finalize_resources(exe):
    b = bytearray(exe.read_bytes())
    pe = struct.unpack_from('<I', b, 0x3c)[0]
    assert b[pe:pe+4] == b'PE\0\0'
    opt = pe + 24
    n = struct.unpack_from('<H', b, pe+6)[0]
    sz = struct.unpack_from('<H', b, pe+20)[0]
    assert struct.unpack_from('<H', b, opt)[0] == 0x20b
    rsrc = None
    for i in range(n):
        sec = opt + sz + i*40
        name = b[sec:sec+8].rstrip(b'\0')
        if name == b'.rsrc':
            vsize, rva, rawsize, raw = struct.unpack_from('<IIII', b, sec+8)
            assert struct.unpack_from('<I', b, raw+72)[0] == 88
            struct.pack_into('<I', b, raw+72, rva+88)
            struct.pack_into('<II', b, opt+112+2*8, rva, vsize)
            rsrc = (rva, vsize)
        if name == b'.idata':
            flags = struct.unpack_from('<I', b, sec+36)[0]
            struct.pack_into('<I', b, sec+36, flags | 0x80000000)
    assert rsrc, 'Missing Windows version resource'
    exe.write_bytes(b)

def main():
    arg = argparse.ArgumentParser()
    arg.add_argument('--test', action='store_true')
    opts = arg.parse_args()
    BUILD.mkdir(exist_ok=True)
    DIST.mkdir(exist_ok=True)
    # Copy the source into the build directory so the include is resolved locally.
    shutil.copyfile(TOOLS / 'launcher.c', BUILD / 'launcher.c')
    generate_html_header()
    common = ['-mabi=ms','-ffreestanding','-fno-stack-protector','-fno-asynchronous-unwind-tables',
              '-fno-unwind-tables','-fno-ident','-fno-builtin','-Os']
    run('gcc','-c','-std=c11','-D_WIN32','-mno-red-zone','-fpie','-fno-jump-tables',
        '-Wall','-Wextra',*common,'launcher.c','-o','launcher.o')
    run(sys.executable,TOOLS/'fix_coff.py','launcher.o','launcher.obj')
    groups = {
        'KERNEL32':['GetStdHandle','WriteFile','ReadFile','SetConsoleTitleW','ExitProcess'],
        'WS2_32':['WSAStartup','WSACleanup','socket','bind','listen','getsockname','accept','recv','send','setsockopt','closesocket'],
        'SHELL32':['ShellExecuteW'],
    }
    libs=[]
    # These stubs exist solely to construct import libraries, not at runtime.
    for dll,funcs in groups.items():
        name=dll.lower()
        (BUILD/(name+'.c')).write_text('\n'.join('void '+f+'(void){}' for f in funcs))
        (BUILD/(name+'.def')).write_text('LIBRARY '+dll+'.dll\nEXPORTS\n'+'\n'.join(funcs)+'\n')
        run('gcc','-c','-fno-pie',*common,name+'.c','-o',name+'.o')
        run('objcopy','-O','pe-x86-64',name+'.o',name+'.obj')
        lib='lib'+name+'.a'
        run('ld','-mi386pep','--dll','--entry','0','--out-implib',lib,
            '-o',name+'-build-only.dll',name+'.obj',name+'.def')
        libs.append(lib)
    run(sys.executable,TOOLS/'make_resource.py')
    run('objcopy','-I','binary','-O','pe-x86-64','-B','i386:x86-64',
        '--rename-section','.data=.rsrc,alloc,load,readonly,data,contents','version.bin','version.obj')
    run('ld','-mi386pep','--subsystem','console','--entry','entry','--dynamicbase','--nxcompat',
        '--high-entropy-va','--enable-reloc-section','-o','SQ64_Studio.exe',
        'launcher.obj','version.obj',*libs)
    exe=BUILD/'SQ64_Studio.exe'
    finalize_resources(exe)
    assert (ROOT/'app/index.html').read_bytes() in exe.read_bytes()
    shutil.copyfile(exe,DIST/'SQ64_Studio.exe')
    print('Created:',DIST/'SQ64_Studio.exe',flush=True)
    if opts.test:
        run('gcc','-std=c11','-O2','-Wall','-Wextra','launcher.c','-o','launcher-test')
        run('gcc','-O2','-Wall','-Wextra',TOOLS/'pe_test_harness.c','-o','pe_test_harness')
        run(sys.executable,TOOLS/'test_launcher.py','./launcher-test')
        run(sys.executable,TOOLS/'test_launcher.py','./pe_test_harness','./SQ64_Studio.exe')

if __name__=='__main__':
    main()
