import { useCallback, useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { getBenchmarkSeedData } from '../lib/biEngine';
import {
  ExpenseRecord,
  FIELD_LIMITS,
  MonthlyRecord,
  RegionName,
  SaleRecord,
  UserProfile,
} from '../types/bi';

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function makeDocId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

const VALID_REGIONS: RegionName[] = ['North', 'East', 'South', 'West'];

function normalizeRegion(val?: string): RegionName {
  const found = VALID_REGIONS.find((r) => r.toLowerCase() === (val || '').trim().toLowerCase());
  return found ?? 'North';
}

export function useBusinessData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [toast, setToast] = useState<{ id: number; type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const initialDemo = useMemo(() => getBenchmarkSeedData('demo-local'), []);
  const [monthlyRecords, setMonthlyRecords] = useState<MonthlyRecord[]>(initialDemo.monthlyRecords);
  const [sales, setSales] = useState<SaleRecord[]>(initialDemo.sales);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(initialDemo.expenses);
  const [profile, setProfile] = useState<UserProfile>({
    ownerId: 'demo-local',
    displayName: 'Executive Analyst',
    companyName: 'Apex Innovations Ltd',
    email: 'workspace@aidecisionintelligence.app',
  });

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4200);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        const demo = getBenchmarkSeedData('demo-local');
        setMonthlyRecords(demo.monthlyRecords);
        setSales(demo.sales);
        setExpenses(demo.expenses);
        setProfile({
          ownerId: 'demo-local',
          displayName: 'Executive Analyst',
          companyName: 'Apex Innovations Ltd',
          email: 'workspace@aidecisionintelligence.app',
        });
        setIsLoadingData(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    setIsLoadingData(true);

    const profilePath = `users/${uid}/private/profile`;
    const profileRef = doc(db, 'users', uid, 'private', 'profile');
    getDoc(profileRef)
      .then(async (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            ownerId: uid,
            displayName: String(data.displayName || user.displayName || 'Executive User'),
            companyName: String(data.companyName || 'Apex Innovations Ltd'),
            email: String(data.email || user.email || ''),
          });
        } else {
          const defaultDisplay = sanitizeText(user.displayName || user.email?.split('@')[0] || 'Executive User', FIELD_LIMITS.MAX_NAME_LEN);
          const defaultEmail = sanitizeText(user.email || '', FIELD_LIMITS.MAX_EMAIL_LEN);
          const newProfile: UserProfile = {
            ownerId: uid,
            displayName: defaultDisplay,
            companyName: 'Apex Innovations Ltd',
            email: defaultEmail,
          };
          await setDoc(profileRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }
      })
      .catch((error) => {
        handleFirestoreError(error, OperationType.GET, profilePath);
      });

    const monthlyPath = `users/${uid}/monthlyRecords`;
    const monthlyQuery = query(
      collection(db, monthlyPath),
      where('ownerId', '==', uid),
      orderBy('period', 'asc'),
      limit(100)
    );

    const salesPath = `users/${uid}/sales`;
    const salesQuery = query(
      collection(db, salesPath),
      where('ownerId', '==', uid),
      orderBy('date', 'desc'),
      limit(100)
    );

    const expensesPath = `users/${uid}/expenses`;
    const expensesQuery = query(
      collection(db, expensesPath),
      where('ownerId', '==', uid),
      orderBy('date', 'desc'),
      limit(100)
    );

    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount++;
      if (loadedCount >= 3) {
        setIsLoadingData(false);
      }
    };

    const unsubMonthly = onSnapshot(
      monthlyQuery,
      (snapshot) => {
        const rows: MonthlyRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            period: String(data.period),
            revenue: Number(data.revenue) || 0,
            expenses: Number(data.expenses) || 0,
            customers: Number(data.customers) || 0,
            productsSold: Number(data.productsSold) || 0,
            notes: String(data.notes || ''),
          };
        });
        setMonthlyRecords(rows);
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, monthlyPath);
      }
    );

    const unsubSales = onSnapshot(
      salesQuery,
      (snapshot) => {
        const rows: SaleRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            date: String(data.date),
            period: String(data.period),
            productName: String(data.productName),
            category: String(data.category),
            region: normalizeRegion(data.region ? String(data.region) : undefined),
            unitsSold: Number(data.unitsSold) || 1,
            unitPrice: Number(data.unitPrice) || 0,
            totalRevenue: Number(data.totalRevenue) || 0,
          };
        });
        setSales(rows);
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, salesPath);
      }
    );

    const unsubExpenses = onSnapshot(
      expensesQuery,
      (snapshot) => {
        const rows: ExpenseRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            date: String(data.date),
            period: String(data.period),
            category: String(data.category),
            description: String(data.description || ''),
            amount: Number(data.amount) || 0,
          };
        });
        setExpenses(rows);
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, expensesPath);
      }
    );

    return () => {
      unsubMonthly();
      unsubSales();
      unsubExpenses();
    };
  }, [authReady, user]);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('success', 'Signed in to your cloud BI workspace.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('error', 'Google sign-in failed. Please try again.');
      }
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('info', 'Signed out. Switched to local preview workspace.');
    } catch {
      showToast('error', 'Failed to sign out.');
    }
  }, [showToast]);

  const saveMonthlyRecord = useCallback(
    async (input: {
      period: string;
      revenue: number;
      expenses: number;
      customers: number;
      productsSold: number;
      notes: string;
    }) => {
      if (!FIELD_LIMITS.PERIOD_REGEX.test(input.period)) {
        showToast('error', 'Period must follow YYYY-MM format (e.g. 2026-09).');
        return false;
      }

      const cleanRecord = {
        period: input.period,
        revenue: clampNumber(input.revenue, 0, FIELD_LIMITS.MAX_MONEY),
        expenses: clampNumber(input.expenses, 0, FIELD_LIMITS.MAX_MONEY),
        customers: Math.round(clampNumber(input.customers, 0, FIELD_LIMITS.MAX_CUSTOMERS)),
        productsSold: Math.round(clampNumber(input.productsSold, 0, FIELD_LIMITS.MAX_UNITS)),
        notes: sanitizeText(input.notes, FIELD_LIMITS.MAX_NOTES_LEN),
      };

      if (!user) {
        setMonthlyRecords((prev) => {
          const exists = prev.some((r) => r.period === cleanRecord.period);
          const nextItem: MonthlyRecord = {
            id: cleanRecord.period,
            ownerId: 'demo-local',
            ...cleanRecord,
          };
          const updated = exists
            ? prev.map((r) => (r.period === cleanRecord.period ? nextItem : r))
            : [...prev, nextItem];
          return updated.sort((a, b) => a.period.localeCompare(b.period));
        });
        showToast('success', `Saved ${cleanRecord.period} record to local workspace.`);
        return true;
      }

      setIsMutating(true);
      const uid = user.uid;
      const docPath = `users/${uid}/monthlyRecords/${cleanRecord.period}`;
      const docRef = doc(db, 'users', uid, 'monthlyRecords', cleanRecord.period);
      try {
        const existing = await getDoc(docRef);
        if (existing.exists()) {
          await setDoc(
            docRef,
            {
              ownerId: uid,
              period: cleanRecord.period,
              revenue: cleanRecord.revenue,
              expenses: cleanRecord.expenses,
              customers: cleanRecord.customers,
              productsSold: cleanRecord.productsSold,
              notes: cleanRecord.notes,
              createdAt: existing.data().createdAt,
              updatedAt: serverTimestamp(),
            },
            { merge: false }
          );
        } else {
          await setDoc(docRef, {
            ownerId: uid,
            ...cleanRecord,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showToast('success', `Synced ${cleanRecord.period} monthly record to Firestore.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [showToast, user]
  );

  const addSaleRecord = useCallback(
    async (input: {
      date: string;
      productName: string;
      category: string;
      region?: RegionName;
      unitsSold: number;
      unitPrice: number;
    }) => {
      if (!FIELD_LIMITS.DATE_REGEX.test(input.date)) {
        showToast('error', 'Sale date must follow YYYY-MM-DD format.');
        return false;
      }
      const productName = sanitizeText(input.productName, FIELD_LIMITS.MAX_PRODUCT_LEN);
      const category = sanitizeText(input.category || 'Software', FIELD_LIMITS.MAX_CATEGORY_LEN);
      const region = normalizeRegion(input.region);
      if (!productName) {
        showToast('error', 'Please enter a product name.');
        return false;
      }

      const unitsSold = Math.round(clampNumber(input.unitsSold, 1, FIELD_LIMITS.MAX_UNITS));
      const unitPrice = clampNumber(input.unitPrice, 0, FIELD_LIMITS.MAX_MONEY);
      const totalRevenue = clampNumber(unitsSold * unitPrice, 0, FIELD_LIMITS.MAX_MONEY);
      const period = input.date.slice(0, 7);
      const id = makeDocId('sale');

      if (!user) {
        setSales((prev) => [
          {
            id,
            ownerId: 'demo-local',
            date: input.date,
            period,
            productName,
            category,
            region,
            unitsSold,
            unitPrice,
            totalRevenue,
          },
          ...prev,
        ]);
        showToast('success', `Logged ${productName} sale (${region}) in local workspace.`);
        return true;
      }

      setIsMutating(true);
      const uid = user.uid;
      const docPath = `users/${uid}/sales/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'sales', id), {
          ownerId: uid,
          date: input.date,
          period,
          productName,
          category,
          region,
          unitsSold,
          unitPrice,
          totalRevenue,
          createdAt: serverTimestamp(),
        });
        showToast('success', `Logged ${productName} transaction to Firestore.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [showToast, user]
  );

  const addExpenseRecord = useCallback(
    async (input: {
      date: string;
      category: string;
      description: string;
      amount: number;
    }) => {
      if (!FIELD_LIMITS.DATE_REGEX.test(input.date)) {
        showToast('error', 'Expense date must follow YYYY-MM-DD format.');
        return false;
      }
      const category = sanitizeText(input.category || 'Operations & Admin', FIELD_LIMITS.MAX_CATEGORY_LEN);
      const description = sanitizeText(input.description, FIELD_LIMITS.MAX_DESC_LEN);
      const amount = clampNumber(input.amount, 0, FIELD_LIMITS.MAX_MONEY);
      const period = input.date.slice(0, 7);
      const id = makeDocId('exp');

      if (!user) {
        setExpenses((prev) => [
          {
            id,
            ownerId: 'demo-local',
            date: input.date,
            period,
            category,
            description,
            amount,
          },
          ...prev,
        ]);
        showToast('success', `Logged ${category} expense in local workspace.`);
        return true;
      }

      setIsMutating(true);
      const uid = user.uid;
      const docPath = `users/${uid}/expenses/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'expenses', id), {
          ownerId: uid,
          date: input.date,
          period,
          category,
          description,
          amount,
          createdAt: serverTimestamp(),
        });
        showToast('success', `Logged ${category} expense to Firestore.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [showToast, user]
  );

  const deleteRecord = useCallback(
    async (collectionName: 'monthlyRecords' | 'sales' | 'expenses', id: string) => {
      if (!FIELD_LIMITS.ID_REGEX.test(id)) return;
      if (!user) {
        if (collectionName === 'monthlyRecords') {
          setMonthlyRecords((prev) => prev.filter((r) => r.id !== id));
        } else if (collectionName === 'sales') {
          setSales((prev) => prev.filter((r) => r.id !== id));
        } else {
          setExpenses((prev) => prev.filter((r) => r.id !== id));
        }
        showToast('info', 'Record removed from local workspace.');
        return;
      }

      setIsMutating(true);
      const uid = user.uid;
      const docPath = `users/${uid}/${collectionName}/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, collectionName, id));
        showToast('info', 'Record deleted from Firestore.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      } finally {
        setIsMutating(false);
      }
    },
    [showToast, user]
  );

  const seedBenchmarkData = useCallback(async () => {
    if (!user) {
      const demo = getBenchmarkSeedData('demo-local');
      setMonthlyRecords(demo.monthlyRecords);
      setSales(demo.sales);
      setExpenses(demo.expenses);
      showToast('success', 'Reset local workspace to multi-year benchmark dataset.');
      return;
    }

    setIsMutating(true);
    const uid = user.uid;
    const demo = getBenchmarkSeedData(uid);
    const basePath = `users/${uid}`;
    try {
      const [mSnap, sSnap, eSnap] = await Promise.all([
        getDocs(query(collection(db, `${basePath}/monthlyRecords`), where('ownerId', '==', uid), limit(100))),
        getDocs(query(collection(db, `${basePath}/sales`), where('ownerId', '==', uid), limit(100))),
        getDocs(query(collection(db, `${basePath}/expenses`), where('ownerId', '==', uid), limit(100))),
      ]);

      const batch = writeBatch(db);
      mSnap.docs.forEach((d) => batch.delete(d.ref));
      sSnap.docs.forEach((d) => batch.delete(d.ref));
      eSnap.docs.forEach((d) => batch.delete(d.ref));

      demo.monthlyRecords.forEach((rec) => {
        batch.set(doc(db, 'users', uid, 'monthlyRecords', rec.id), {
          ownerId: uid,
          period: rec.period,
          revenue: rec.revenue,
          expenses: rec.expenses,
          customers: rec.customers,
          productsSold: rec.productsSold,
          notes: rec.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      demo.sales.forEach((sale) => {
        batch.set(doc(db, 'users', uid, 'sales', sale.id), {
          ownerId: uid,
          date: sale.date,
          period: sale.period,
          productName: sale.productName,
          category: sale.category,
          region: sale.region || 'North',
          unitsSold: sale.unitsSold,
          unitPrice: sale.unitPrice,
          totalRevenue: sale.totalRevenue,
          createdAt: serverTimestamp(),
        });
      });

      demo.expenses.forEach((exp) => {
        batch.set(doc(db, 'users', uid, 'expenses', exp.id), {
          ownerId: uid,
          date: exp.date,
          period: exp.period,
          category: exp.category,
          description: exp.description,
          amount: exp.amount,
          createdAt: serverTimestamp(),
        });
      });

      await batch.commit();
      showToast('success', 'Seeded multi-year benchmark dataset to Firestore.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, basePath);
    } finally {
      setIsMutating(false);
    }
  }, [showToast, user]);

  const ingestCsvRows = useCallback(
    async (targetCategory: 'monthly' | 'sales' | 'expenses', csvText: string) => {
      const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      if (lines.length < 2) {
        showToast('error', 'CSV must include a header row and at least one data row.');
        return 0;
      }

      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const rows = lines.slice(1, 51);

      let count = 0;
      const uid = user ? user.uid : 'demo-local';
      const batch = user ? writeBatch(db) : null;

      const newMonthly: MonthlyRecord[] = [];
      const newSales: SaleRecord[] = [];
      const newExpenses: ExpenseRecord[] = [];

      for (const line of rows) {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const rowMap: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowMap[h] = cols[idx] ?? '';
        });

        if (targetCategory === 'monthly') {
          const period = rowMap['period'] || cols[0] || '';
          if (!FIELD_LIMITS.PERIOD_REGEX.test(period)) continue;
          const revenue = clampNumber(Number(rowMap['revenue'] ?? cols[1]), 0, FIELD_LIMITS.MAX_MONEY);
          const expVal = clampNumber(Number(rowMap['expenses'] ?? cols[2]), 0, FIELD_LIMITS.MAX_MONEY);
          const customers = Math.round(clampNumber(Number(rowMap['customers'] ?? cols[3] ?? 0), 0, FIELD_LIMITS.MAX_CUSTOMERS));
          const productsSold = Math.round(
            clampNumber(Number(rowMap['productssold'] ?? rowMap['products'] ?? cols[4] ?? 0), 0, FIELD_LIMITS.MAX_UNITS)
          );
          const notes = sanitizeText(rowMap['notes'] ?? cols[5] ?? 'Imported via CSV', FIELD_LIMITS.MAX_NOTES_LEN);
          const rec: MonthlyRecord = { id: period, ownerId: uid, period, revenue, expenses: expVal, customers, productsSold, notes };
          newMonthly.push(rec);
          if (batch && user) {
            batch.set(doc(db, 'users', uid, 'monthlyRecords', period), {
              ownerId: uid,
              period,
              revenue,
              expenses: expVal,
              customers,
              productsSold,
              notes,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          count++;
        } else if (targetCategory === 'sales') {
          const date = rowMap['date'] || cols[0] || '';
          if (!FIELD_LIMITS.DATE_REGEX.test(date)) continue;
          const period = date.slice(0, 7);
          const productName = sanitizeText(rowMap['productname'] ?? rowMap['product'] ?? cols[1] ?? '', FIELD_LIMITS.MAX_PRODUCT_LEN);
          if (!productName) continue;
          const category = sanitizeText(rowMap['category'] ?? cols[2] ?? 'Software', FIELD_LIMITS.MAX_CATEGORY_LEN);
          const region = normalizeRegion(rowMap['region'] ?? cols[5]);
          const unitsSold = Math.round(clampNumber(Number(rowMap['unitssold'] ?? rowMap['units'] ?? cols[3] ?? 1), 1, FIELD_LIMITS.MAX_UNITS));
          const unitPrice = clampNumber(Number(rowMap['unitprice'] ?? rowMap['price'] ?? cols[4] ?? 0), 0, FIELD_LIMITS.MAX_MONEY);
          const totalRevenue = clampNumber(unitsSold * unitPrice, 0, FIELD_LIMITS.MAX_MONEY);
          const id = makeDocId('csvsale');
          newSales.push({ id, ownerId: uid, date, period, productName, category, region, unitsSold, unitPrice, totalRevenue });
          if (batch && user) {
            batch.set(doc(db, 'users', uid, 'sales', id), {
              ownerId: uid,
              date,
              period,
              productName,
              category,
              region,
              unitsSold,
              unitPrice,
              totalRevenue,
              createdAt: serverTimestamp(),
            });
          }
          count++;
        } else {
          const date = rowMap['date'] || cols[0] || '';
          if (!FIELD_LIMITS.DATE_REGEX.test(date)) continue;
          const period = date.slice(0, 7);
          const category = sanitizeText(rowMap['category'] ?? cols[1] ?? 'Operations & Admin', FIELD_LIMITS.MAX_CATEGORY_LEN);
          const description = sanitizeText(rowMap['description'] ?? cols[2] ?? 'CSV Expense', FIELD_LIMITS.MAX_DESC_LEN);
          const amount = clampNumber(Number(rowMap['amount'] ?? cols[3] ?? 0), 0, FIELD_LIMITS.MAX_MONEY);
          const id = makeDocId('csvexp');
          newExpenses.push({ id, ownerId: uid, date, period, category, description, amount });
          if (batch && user) {
            batch.set(doc(db, 'users', uid, 'expenses', id), {
              ownerId: uid,
              date,
              period,
              category,
              description,
              amount,
              createdAt: serverTimestamp(),
            });
          }
          count++;
        }
      }

      if (count === 0) {
        showToast('error', 'No valid rows matched the selected CSV category schema.');
        return 0;
      }

      if (!user) {
        if (newMonthly.length > 0) {
          setMonthlyRecords((prev) => {
            const map = new Map(prev.map((r) => [r.period, r]));
            newMonthly.forEach((r) => map.set(r.period, r));
            return Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period));
          });
        }
        if (newSales.length > 0) setSales((prev) => [...newSales, ...prev]);
        if (newExpenses.length > 0) setExpenses((prev) => [...newExpenses, ...prev]);
        showToast('success', `Ingested ${count} records into local workspace.`);
        return count;
      }

      setIsMutating(true);
      try {
        await batch!.commit();
        showToast('success', `Ingested ${count} records into Firestore.`);
        return count;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
        return 0;
      } finally {
        setIsMutating(false);
      }
    },
    [showToast, user]
  );

  const sortedMonthly = useMemo(
    () => [...monthlyRecords].sort((a, b) => a.period.localeCompare(b.period)),
    [monthlyRecords]
  );

  return {
    user,
    authReady,
    isLoadingData,
    isMutating,
    profile,
    monthlyRecords: sortedMonthly,
    sales,
    expenses,
    toast,
    showToast,
    handleSignIn,
    handleSignOut,
    saveMonthlyRecord,
    addSaleRecord,
    addExpenseRecord,
    deleteRecord,
    seedBenchmarkData,
    ingestCsvRows,
  };
}
