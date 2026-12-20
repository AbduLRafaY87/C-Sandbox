#include <stdio.h>

void show(int n)
{
    if (n == 0)
    {
        printf("* ");
        return;
    }
    printf("%d ", n);
    show(n - 1);
    printf("%d ", n);
}

int mystery(int n)
{
    if (n < 10)
    {
        return n;
    }
    return mystery(n / 10) + n % 10;
}

int main()
{
    show(3);
    printf("\n");
    printf("%d\n", mystery(2046));
    return 0;
}
