import subprocess
result = subprocess.run(['npx', 'tsc', '--noEmit'], cwd='/home/imarchitasthana/Projects/Orovi/Orovi/web', capture_output=True, text=True, timeout=60)
print(result.stdout)
print(result.stderr)
print('exit_code:', result.returncode)