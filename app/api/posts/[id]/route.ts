import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, getDoc, updateDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { SocialPost, PostStatus } from '@/lib/types';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const postRef = doc(db, 'posts', id);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const postData = postSnap.data() as SocialPost;

    const attributionQuery = query(
      collection(db, 'attribution'),
      where('postId', '==', id)
    );
    const attributionSnap = await getDocs(attributionQuery);
    const attribution = attributionSnap.docs[0]?.data() || null;

    return NextResponse.json({
      post: { ...postData, id: postSnap.id },
      attribution
    });
  } catch (error) {
    console.error('Error fetching post:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, scheduledTime } = body as {
      status?: PostStatus;
      scheduledTime?: string;
    };

    const postRef = doc(db, 'posts', id);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (status) updateData.status = status;
    if (scheduledTime) updateData.scheduledTime = scheduledTime;

    await updateDoc(postRef, updateData);

    if (scheduledTime) {
      const queueQuery = query(
        collection(db, 'contentQueue'),
        where('postId', '==', id)
      );
      const queueSnap = await getDocs(queueQuery);

      if (!queueSnap.empty) {
        const queueDocId = queueSnap.docs[0].id;
        const { Timestamp } = await import('firebase/firestore');
        await updateDoc(doc(db, 'contentQueue', queueDocId), {
          scheduledTime: Timestamp.fromDate(new Date(scheduledTime))
        });
      }
    }

    const updatedSnap = await getDoc(postRef);
    return NextResponse.json({ post: { ...updatedSnap.data(), id: updatedSnap.id } });
  } catch (error) {
    console.error('Error updating post:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const postRef = doc(db, 'posts', id);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const queueQuery = query(
      collection(db, 'contentQueue'),
      where('postId', '==', id)
    );
    const queueSnap = await getDocs(queueQuery);

    if (!queueSnap.empty) {
      const queueDocId = queueSnap.docs[0].id;
      await deleteDoc(doc(db, 'contentQueue', queueDocId));
    }

    await deleteDoc(postRef);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting post:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
