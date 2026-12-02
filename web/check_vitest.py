import subprocess
result = subprocess.run(['npx', 'vitest', 'run'], cwd='/home/imarchitasthana/Projects/Orovi/Orovi/web', capture_output=True, text=True, timeout=120)
print(result.stdout)
print(result.stderr)
print('exit_code:', result.returncode)