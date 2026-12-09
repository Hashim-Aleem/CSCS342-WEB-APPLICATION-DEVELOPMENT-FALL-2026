// All communication with Django goes through this file.

const TOKEN_KEY = "store_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Django can send one message ({detail: "..."}) or one message per
// form field ({email: ["..."]}). This picks a message to show at the top.
function getErrorMessage(data) {
  if (data.detail) {
    return String(data.detail);
  }
  if (data.non_field_errors) {
    return data.non_field_errors[0];
  }
  return "Please check the form and try again.";
}

// path:   for example "/products/"
// method: GET (read), POST (add), PATCH (edit) or DELETE
// body:   the data to send (optional)
export async function apiRequest(path, method = "GET", body = null) {
  const options = { method: method, headers: {} };

  const token = getToken();
  if (token) {
    options.headers["Authorization"] = "Token " + token;
  }

  if (body instanceof FormData) {
    // Used for image uploads. The browser sets the content type itself.
    options.body = body;
  } else if (body !== null) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch("/api" + path, options);
  } catch (error) {
    throw new Error("Cannot reach the server. Please try again.");
  }

  // 204 means "success, but nothing to send back" (for example, after a delete).
  if (response.status === 204) {
    return null;
  }

  // If the reply is not JSON, Django is most likely not running.
  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error("The server is not responding. Is Django running?");
  }

  if (!response.ok) {
    // 401 means the saved login is no longer valid, so log out.
    if (response.status === 401 && token) {
      removeToken();
      window.dispatchEvent(new Event("login-expired"));
    }
    const error = new Error(getErrorMessage(data));
    error.status = response.status;
    error.fields = data;
    throw error;
  }

  return data;
}
