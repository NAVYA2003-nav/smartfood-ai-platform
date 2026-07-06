// Renders a notification's title/message in the viewer's current UI language.
// Prefers templateKey + data (translated live via i18next); falls back to the
// raw stored title/message for older records that predate this field or for
// notification types that don't have a template mapped.
export function getNotificationText(t, notification) {
  if (notification?.templateKey) {
    const base = `notifications.templates.${notification.templateKey}`;
    let data = notification.data || {};
    // Embedded role enum values (e.g. "donor", "ngo") should render through the
    // roles.* namespace rather than as raw English inside a translated sentence.
    if (notification.templateKey === 'roleChanged') {
      data = { ...data, beforeRole: t(`roles.${data.beforeRole}`, data.beforeRole), role: t(`roles.${data.role}`, data.role) };
    }
    const title = t(`${base}.title`, data);
    const message = t(`${base}.message`, data);
    if (title !== `${base}.title` && message !== `${base}.message`) {
      return { title, message };
    }
  }
  return { title: notification?.title || '', message: notification?.message || '' };
}
