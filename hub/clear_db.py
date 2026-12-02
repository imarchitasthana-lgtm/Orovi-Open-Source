import sqlite3
conn = sqlite3.connect('/home/imarchitasthana/Projects/Orovi/Orovi/hub/orovi.db')
cursor = conn.cursor()
cursor.execute('DELETE FROM beta_waitlist')
cursor.execute('DELETE FROM referral_codes')
conn.commit()
print('Cleared')