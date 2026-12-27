export const isHeic = ({ name, type }: File) =>
  /^image\/hei[cf]/i.test(type) || /\.hei[cf]$/i.test(name);
