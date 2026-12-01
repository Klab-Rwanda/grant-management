import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEMO_USERS, INITIAL_GRANTS, INITIAL_TRANCHES, INITIAL_MILESTONES, INITIAL_BUDGET_CATEGORIES, INITIAL_DOCUMENTS, INITIAL_TRANSACTIONS, INITIAL_SUBMISSIONS, INITIAL_NOTIFICATIONS, INITIAL_DISCUSSION_THREADS } from '../data/mockData';
const AppContext = createContext(undefined);
export const AppProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(() => {
        const saved = localStorage.getItem('grantstack_user');
        return saved ? JSON.parse(saved) : DEMO_USERS.startup;
    });
    const [isDarkMode, setIsDarkMode] = useState(() => {
        return localStorage.getItem('grantstack_theme') === 'dark';
    });
    const [grants, setGrants] = useState(INITIAL_GRANTS);
    const [activeGrant, setActiveGrant] = useState(INITIAL_GRANTS[0]);
    const [tranches, setTranches] = useState(INITIAL_TRANCHES);
    const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
    const [documents, setDocuments] = useState(INITIAL_DOCUMENTS);
    const [milestones, setMilestones] = useState(INITIAL_MILESTONES);
    const [budgetCategories, setBudgetCategories] = useState(INITIAL_BUDGET_CATEGORIES);
    const [submissions, setSubmissions] = useState(INITIAL_SUBMISSIONS);
    const [discussionThreads, setDiscussionThreads] = useState(INITIAL_DISCUSSION_THREADS);
    const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
    useEffect(() => {
        localStorage.setItem('grantstack_user', JSON.stringify(currentUser));
    }, [currentUser]);
    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('grantstack_theme', 'dark');
        }
        else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('grantstack_theme', 'light');
        }
    }, [isDarkMode]);
    const toggleDarkMode = () => setIsDarkMode(prev => !prev);
    const switchRole = (role) => {
        if (role === 'STARTUP_FOUNDER')
            setCurrentUser(DEMO_USERS.startup);
        else if (role === 'INSTITUTION_OFFICER')
            setCurrentUser(DEMO_USERS.institution);
        else
            setCurrentUser(DEMO_USERS.admin);
    };
    const addTranche = (newTranche) => {
        setTranches(prev => [...prev, newTranche]);
    };
    const updateTrancheStatus = (trancheId, status, comments) => {
        setTranches(prev => prev.map(t => t.id === trancheId ? { ...t, status, reviewerComments: comments || t.reviewerComments } : t));
    };
    const addTransaction = (tx) => {
        const newTx = {
            ...tx,
            id: `tx-${Date.now()}`
        };
        setTransactions(prev => [newTx, ...prev]);
        // Update corresponding budget category actual spent
        if (tx.category && tx.debit > 0) {
            setBudgetCategories(prev => prev.map(cat => {
                if (cat.name.toLowerCase() === tx.category.toLowerCase()) {
                    const newSpent = cat.actualSpent + tx.debit;
                    return {
                        ...cat,
                        actualSpent: newSpent,
                        variance: cat.allocated - newSpent,
                        percentageUsed: Math.min(100, Number(((newSpent / cat.allocated) * 100).toFixed(1)))
                    };
                }
                return cat;
            }));
        }
    };
    const editTransaction = (id, updated) => {
        setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
    };
    const deleteTransaction = (id) => {
        setTransactions(prev => prev.filter(t => t.id !== id));
    };
    const addDocument = (doc) => {
        // Check for duplicate warning if merchant + amount matches
        const isDup = documents.some(d => d.merchantName.toLowerCase() === doc.merchantName.toLowerCase() && Math.abs(d.amount - doc.amount) < 0.01);
        const newDoc = {
            ...doc,
            id: `doc-${Date.now()}`,
            uploadDate: new Date().toISOString().split('T')[0],
            isDuplicateWarning: isDup,
            verificationStatus: isDup ? 'FLAGGED_DUPLICATE' : 'VERIFIED'
        };
        setDocuments(prev => [newDoc, ...prev]);
    };
    const deleteDocument = (id) => {
        setDocuments(prev => prev.filter(d => d.id !== id));
    };
    const updateMilestoneProgress = (id, percent) => {
        setMilestones(prev => prev.map(m => {
            if (m.id === id) {
                return {
                    ...m,
                    completionPercentage: percent,
                    status: percent >= 100 ? 'COMPLETED' : percent > 0 ? 'IN_PROGRESS' : 'NOT_STARTED'
                };
            }
            return m;
        }));
    };
    const addBudgetCategory = (category) => {
        const newCat = {
            ...category,
            id: `bcat-${Date.now()}`,
            actualSpent: 0,
            variance: category.allocated,
            percentageUsed: 0
        };
        setBudgetCategories(prev => [...prev, newCat]);
    };
    const reviewLineItem = (submissionId, transactionId, status, reason, comment) => {
        setSubmissions(prev => prev.map(sub => {
            if (sub.id !== submissionId)
                return sub;
            const updatedItems = sub.items.map(item => {
                if (item.transactionId === transactionId) {
                    return {
                        ...item,
                        status,
                        rejectionReason: reason,
                        reviewerComment: comment
                    };
                }
                return item;
            });
            const approvedCount = updatedItems.filter(i => i.status === 'APPROVED').length;
            const rejectedCount = updatedItems.filter(i => i.status === 'REJECTED' || i.status === 'CORRECTION_REQUESTED').length;
            const reviewedCount = approvedCount + rejectedCount;
            return {
                ...sub,
                items: updatedItems,
                reviewedItemsCount: reviewedCount,
                approvedItemsCount: approvedCount,
                rejectedItemsCount: rejectedCount,
                status: reviewedCount === sub.items.length ? (rejectedCount > 0 ? 'CHANGES_REQUESTED' : 'APPROVED_FOR_DISBURSEMENT') : 'PENDING_REVIEW'
            };
        }));
        // Update in transaction ledger too
        setTransactions(prev => prev.map(tx => {
            if (tx.id === transactionId) {
                return {
                    ...tx,
                    submissionStatus: status === 'APPROVED' ? 'APPROVED' : status === 'REJECTED' ? 'REJECTED' : 'CORRECTION_NEEDED',
                    reviewReason: reason,
                    reviewComment: comment
                };
            }
            return tx;
        }));
    };
    const submitTranchePackage = (trancheId, transactionIds, signedBy, signedAt, validationRef) => {
        const targetTransactions = transactions.filter(t => transactionIds.includes(t.id));
        const totalClaimed = targetTransactions.reduce((acc, curr) => acc + (curr.debit || 0), 0);
        const newSub = {
            id: `sub-${Date.now()}`,
            grantId: activeGrant.id,
            trancheId,
            startupName: currentUser.organizationName,
            submissionDate: new Date().toISOString().split('T')[0],
            totalClaimed,
            itemsCount: targetTransactions.length,
            status: 'PENDING_REVIEW',
            signedBy,
            signedAt,
            signatureTitle: 'Authorized founder sign-off',
            validationRef,
            reviewedItemsCount: 0,
            approvedItemsCount: 0,
            rejectedItemsCount: 0,
            items: targetTransactions.map(tx => ({
                transactionId: tx.id,
                description: tx.description,
                amount: tx.debit,
                category: tx.category,
                date: tx.date,
                evidenceId: tx.receiptId,
                merchantName: tx.merchantName,
                status: 'PENDING'
            }))
        };
        setSubmissions(prev => [newSub, ...prev]);
        updateTrancheStatus(trancheId, 'SUBMITTED', 'Submitted for institutional review.');
        // Mark items as SUBMITTED in ledger
        setTransactions(prev => prev.map(tx => transactionIds.includes(tx.id)
            ? { ...tx, submissionStatus: 'SUBMITTED', isLocked: true }
            : tx));
    };
    const reconcileDisbursement = (trancheId, paymentRef, transferDate, amount, _exchangeRate, bankProofUrl) => {
        setTranches(prev => prev.map(t => {
            if (t.id === trancheId) {
                return {
                    ...t,
                    status: 'DISBURSED_AND_RECONCILED',
                    paymentReference: paymentRef,
                    disbursedDate: transferDate,
                    bankProofUrl: bankProofUrl || 'https://sample-proof.org/wire.pdf',
                    reviewerComments: `Disbursement reconciled externally. Reference #${paymentRef}`
                };
            }
            return t;
        }));
        // Add income ledger transaction for the startup
        addTransaction({
            date: transferDate,
            description: `Grant Tranche Inflow - Ref #${paymentRef}`,
            category: 'Grant Inflow',
            account: 'Operating Bank Account (SVB)',
            debit: 0,
            credit: amount,
            grantId: activeGrant.id,
            trancheId
        });
        // Update grant totals
        setGrants(prev => prev.map(g => {
            if (g.id === activeGrant.id) {
                const newReceived = g.totalReceived + amount;
                return {
                    ...g,
                    totalReceived: newReceived,
                    remainingAmount: g.totalAwarded - newReceived
                };
            }
            return g;
        }));
    };
    const addDiscussionReply = (targetType, targetId, subject, body) => {
        const timestamp = new Date().toISOString();
        const reply = {
            id: `reply-${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorRole: currentUser.role,
            body,
            createdAt: timestamp
        };
        setDiscussionThreads(prev => {
            const existingIndex = prev.findIndex(thread => thread.targetType === targetType && thread.targetId === targetId);
            if (existingIndex === -1) {
                return [...prev, {
                        id: `thread-${Date.now()}`,
                        targetType,
                        targetId,
                        subject,
                        status: 'OPEN',
                        createdAt: timestamp,
                        updatedAt: timestamp,
                        replies: [reply]
                    }];
            }
            return prev.map((thread, index) => index === existingIndex
                ? {
                    ...thread,
                    subject,
                    status: 'OPEN',
                    updatedAt: timestamp,
                    replies: [...thread.replies, reply]
                }
                : thread);
        });
    };
    const setDiscussionThreadResolved = (threadId, resolved) => {
        setDiscussionThreads(prev => prev.map(thread => thread.id === threadId
            ? { ...thread, status: resolved ? 'RESOLVED' : 'OPEN' }
            : thread));
    };
    const markNotificationAsRead = (id) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    };
    return (<AppContext.Provider value={{
            currentUser,
            setCurrentUser,
            switchRole,
            isDarkMode,
            toggleDarkMode,
            grants,
            activeGrant,
            setActiveGrant,
            tranches,
            addTranche,
            updateTrancheStatus,
            transactions,
            addTransaction,
            editTransaction,
            deleteTransaction,
            documents,
            addDocument,
            deleteDocument,
            milestones,
            updateMilestoneProgress,
            budgetCategories,
            addBudgetCategory,
            submissions,
            reviewLineItem,
            submitTranchePackage,
            reconcileDisbursement,
            discussionThreads,
            addDiscussionReply,
            setDiscussionThreadResolved,
            notifications,
            markNotificationAsRead
        }}>
      {children}
    </AppContext.Provider>);
};
export const useApp = () => {
    const context = useContext(AppContext);
    if (!context)
        throw new Error('useApp must be used within an AppProvider');
    return context;
};
