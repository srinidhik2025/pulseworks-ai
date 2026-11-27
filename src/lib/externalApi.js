const usersUrl = 'https://jsonplaceholder.typicode.com/users?_limit=5';

export async function getSampleUsers(signal) {
  const response = await fetch(usersUrl, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Sample users could not be loaded (${response.status}).`);
  }

  const users = await response.json();
  if (!Array.isArray(users)) {
    throw new Error('The sample users response was not a list.');
  }

  return users.slice(0, 5).map(user => {
    if (
      !user
      || (typeof user.id !== 'number' && typeof user.id !== 'string')
      || typeof user.name !== 'string'
      || typeof user.email !== 'string'
    ) {
      throw new Error('The sample users response had an unexpected format.');
    }

    return { id: user.id, name: user.name, email: user.email };
  });
}
