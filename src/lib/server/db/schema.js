import { pgTable, uuid, text, boolean, timestamp, date, smallint, integer, index, uniqueIndex, primaryKey } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const roles = pgTable('roles', {
  id: smallint('id').primaryKey(),
  code: text('code').notNull(),
  nom: text('nom').notNull(),
  description: text('description'),
}, (t) => [uniqueIndex('roles_code_unique').on(t.code)]);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  nom: text('nom').notNull(),
  prenom: text('prenom').notNull(),
  pseudo: text('pseudo'),
  bio: text('bio'),
  telephone: text('telephone').notNull(),
  email: text('email').notNull(),
  emailVerified: boolean('email_verified').notNull().default(false),
  passwordHash: text('password_hash').notNull(),
  roleId: smallint('role_id').notNull().default(1).references(() => roles.id, { onDelete: 'restrict' }),
  avatarUrl: text('avatar_url'),
  avatarId: text('avatar_id'),
  suspendedAt: timestamp('suspended_at', { withTimezone: true }),
  suspendedReason: text('suspended_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('users_email_unique').on(t.email),
  uniqueIndex('users_telephone_unique').on(t.telephone),
  uniqueIndex('users_pseudo_unique').on(sql`lower(${t.pseudo})`),
  index('users_role_idx').on(t.roleId),
]);

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [index('sessions_user_idx').on(t.userId)]);

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  day: date('day').notNull(),
  // 'jour' = la photo du jour (une seule par jour). 'libre' n'est plus utilisé : les anciennes restent affichées.
  kind: text('kind').notNull().default('jour'),
  caption: text('caption'),
  area: text('area'),
  createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('posts_user_day_unique').on(t.userId, t.day).where(sql`kind = 'jour'`),
  index('posts_user_day_idx').on(t.userId, t.day),
  index('posts_day_created_idx').on(t.day, t.createdAt),
]);

// Jours de décembre déclarés via le formulaire Google d'avant le site (pas de photo derrière).
// Comptés avec les photos du jour dans le classement et la bande des jours ; un jour présent des deux côtés compte une fois.
export const declaredDays = pgTable('declared_days', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  day: date('day').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

export const photos = pgTable('photos', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  position: smallint('position').notNull(),
  url: text('url').notNull(),
  storageId: text('storage_id').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
}, (t) => [index('photos_post_idx').on(t.postId)]);

export const reports = pgTable('reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  reporterId: uuid('reporter_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  note: text('note'),
  status: text('status').notNull().default('ouvert'),
  handledBy: uuid('handled_by').references(() => users.id, { onDelete: 'set null' }),
  handledAt: timestamp('handled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('reports_post_reporter_unique').on(t.postId, t.reporterId),
  index('reports_status_idx').on(t.status, t.createdAt),
]);

export const announcements = pgTable('announcements', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  authorId: uuid('author_id').references(() => users.id, { onDelete: 'set null' }),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('announcements_ends_idx').on(t.endsAt)]);

export const events = pgTable('events', {
  id: uuid('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  place: text('place').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  posterUrl: text('poster_url'),
  posterId: text('poster_id'),
  posterWidth: integer('poster_width'),
  posterHeight: integer('poster_height'),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('events_starts_idx').on(t.startsAt)]);

export const eventAttendees = pgTable('event_attendees', {
  eventId: uuid('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.eventId, t.userId] })]);

export const adminLogs = pgTable('admin_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type'),
  targetId: text('target_id'),
  targetLabel: text('target_label'),
  details: text('details'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('admin_logs_created_idx').on(t.createdAt)]);

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const tokens = pgTable('tokens', {
  id: text('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  newEmail: text('new_email'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [index('tokens_user_kind_idx').on(t.userId, t.kind)]);
