import { initializeTestEnvironment, RulesTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import fs from 'node:fs'
import path from 'node:path'

let testEnv: RulesTestEnvironment

const rules = fs.readFileSync(path.resolve(process.cwd(), '../../firestore.rules'), 'utf8')

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'bubblegum-dev',
    firestore: { rules },
  })
})

afterAll(async () => {
  await testEnv?.cleanup()
})

describe('Firestore Rules', () => {
  test('unauthenticated cannot create talent profile', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    const ref = db.collection('talent_profiles').doc('t1')
    await assertFails(ref.set({ ownerUserId: 'u1', slug: 'x', legalName: 'L', stageName: 'S', status: 'draft' }))
  })

  test('owner can create own draft talent profile', async () => {
    const ctx = testEnv.authenticatedContext('u1')
    const db = ctx.firestore()
    const ref = db.collection('talent_profiles').doc()
    await assertSucceeds(
      ref.set({ ownerUserId: 'u1', slug: 's', legalName: 'L', stageName: 'S', status: 'draft', createdAt: new Date(), updatedAt: new Date() })
    )
  })

  test('non-owner cannot update someone else\'s talent', async () => {
    const owner = testEnv.authenticatedContext('owner')
    const dbOwner = owner.firestore()
    const ref = dbOwner.collection('talent_profiles').doc('t2')
    await ref.set({ ownerUserId: 'owner', slug: 't', legalName: 'L', stageName: 'S', status: 'draft' })

    const other = testEnv.authenticatedContext('other')
    const dbOther = other.firestore()
    await assertFails(dbOther.collection('talent_profiles').doc('t2').update({ stageName: 'Hack' }))
  })

  test('public can read photos subcollection', async () => {
    const admin = testEnv.authenticatedContext('admin', { admin: true })
    const dbAdmin = admin.firestore()
    const tRef = dbAdmin.collection('talent_profiles').doc('t3')
    await tRef.set({ ownerUserId: 'x', slug: 'x', legalName: 'L', stageName: 'S', status: 'approved' })
    await tRef.collection('photos').doc('p1').set({ path: 'photos/x.jpg', kind: 'headshot', isPrimary: true, uploadedAt: new Date() })

    const anon = testEnv.unauthenticatedContext().firestore()
    await assertSucceeds(anon.collection('talent_profiles').doc('t3').collection('photos').doc('p1').get())
  })

  test('only admin/agent can update approvals', async () => {
    const owner = testEnv.authenticatedContext('owner')
    const dbOwner = owner.firestore()
    const tRef = dbOwner.collection('talent_profiles').doc('t4')
    await tRef.set({ ownerUserId: 'owner', slug: 'x', legalName: 'L', stageName: 'S', status: 'pending_review' })
    await tRef.collection('approvals').doc('a1').set({ status: 'pending', submittedBy: 'owner', submittedAt: new Date() })

    const agent = testEnv.authenticatedContext('agent', { agent: true })
    const dbAgent = agent.firestore()
    await assertSucceeds(tRef.collection('approvals').doc('a1').update({ status: 'approved', reviewedBy: 'agent' }))

    const talent = testEnv.authenticatedContext('owner', { talent: true })
    const dbTalent = talent.firestore()
    await assertFails(tRef.collection('approvals').doc('a1').update({ status: 'rejected', reviewedBy: 'owner' }))
  })

  test('only owner/admin can write photos; public read allowed', async () => {
    const owner = testEnv.authenticatedContext('owner')
    const dbOwner = owner.firestore()
    const tRef = dbOwner.collection('talent_profiles').doc('t5')
    await tRef.set({ ownerUserId: 'owner', slug: 'x', legalName: 'L', stageName: 'S', status: 'draft' })

    // Owner can create photo
    await assertSucceeds(tRef.collection('photos').doc('p1').set({ path: 'photos/x.jpg', kind: 'headshot', isPrimary: true, uploadedAt: new Date() }))

    // Other user cannot create photo
    const other = testEnv.authenticatedContext('other')
    await assertFails(other.firestore().collection('talent_profiles').doc('t5').collection('photos').doc('p2').set({ path: 'photos/y.jpg', kind: 'headshot', isPrimary: false, uploadedAt: new Date() }))

    // Admin can update photo
    const admin = testEnv.authenticatedContext('admin', { admin: true })
    await assertSucceeds(admin.firestore().collection('talent_profiles').doc('t5').collection('photos').doc('p1').update({ isPrimary: false }))

    // Public can read photo
    await assertSucceeds(testEnv.unauthenticatedContext().firestore().collection('talent_profiles').doc('t5').collection('photos').doc('p1').get())
  })

  test('lightboxes are admin/agent only', async () => {
    const agent = testEnv.authenticatedContext('agent', { agent: true })
    const dbAgent = agent.firestore()
    await assertSucceeds(dbAgent.collection('lightboxes').doc('lb1').set({ title: 'LB' }))
    await assertSucceeds(dbAgent.collection('lightboxes').doc('lb1').get())

    const talent = testEnv.authenticatedContext('tal', { talent: true })
    await assertFails(talent.firestore().collection('lightboxes').doc('lb1').get())
  })

  test('campaigns restricted to admin/agent', async () => {
    const agent = testEnv.authenticatedContext('agent', { agent: true })
    await assertSucceeds(agent.firestore().collection('campaigns').doc('c1').set({ title: 'Brief' }))
    await assertSucceeds(agent.firestore().collection('campaigns').doc('c1').get())

    const talent = testEnv.authenticatedContext('tal', { talent: true })
    await assertFails(talent.firestore().collection('campaigns').doc('c1').get())
  })

  test('campaign subcollections inherit admin/agent, availabilities allow signed-in', async () => {
    const agent = testEnv.authenticatedContext('agent', { agent: true })
    const dbAgent = agent.firestore()
    const cRef = dbAgent.collection('campaigns').doc('c2')
    await cRef.set({ title: 'C2' })
    await assertSucceeds(cRef.collection('roles').doc('r1').set({ name: 'Lead' }))
    await assertSucceeds(cRef.collection('documents').doc('d1').set({ name: 'Script.pdf' }))
    await assertSucceeds(cRef.collection('auditions').doc('a1').set({ date: '2025-10-10' }))

    const signedIn = testEnv.authenticatedContext('u3')
    await assertSucceeds(signedIn.firestore().collection('campaigns').doc('c2').collection('availabilities').doc('v1').set({ userId: 'u3', status: 'yes' }))
  })

  test('bookings readable by owner or admin/agent; created by signed-in', async () => {
    const user = testEnv.authenticatedContext('u1')
    const dbUser = user.firestore()
    const ref = dbUser.collection('bookings').doc('b1')
    await assertSucceeds(ref.set({ createdBy: 'u1', slot: '2025-09-09T10:00:00Z' }))

    const other = testEnv.authenticatedContext('u2')
    await assertFails(other.firestore().collection('bookings').doc('b1').get())

    const agent = testEnv.authenticatedContext('agent', { agent: true })
    await assertSucceeds(agent.firestore().collection('bookings').doc('b1').get())
  })

  test('invoices only admin/accounts may read/write', async () => {
    const accounts = testEnv.authenticatedContext('acct', { accounts: true })
    const dbAcc = accounts.firestore()
    await assertSucceeds(dbAcc.collection('invoices').doc('inv1').set({ total: 100 }))
    await assertSucceeds(dbAcc.collection('invoices').doc('inv1').get())

    const talent = testEnv.authenticatedContext('tal', { talent: true })
    await assertFails(talent.firestore().collection('invoices').doc('inv1').get())
  })

  test('audit logs readable only by admin', async () => {
    const admin = testEnv.authenticatedContext('admin', { admin: true })
    await assertSucceeds(admin.firestore().collection('audit_logs').limit(1).get())

    const talent = testEnv.authenticatedContext('tal', { talent: true })
    await assertFails(talent.firestore().collection('audit_logs').limit(1).get())
  })
})
