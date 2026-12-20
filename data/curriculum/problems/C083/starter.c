#include <stdio.h>

int stepSum(int n)
{
    if (n == 0)
    {
        return 0;
    }
    return n + stepSum(n - 2);
}

int main()
{
    int n;
    scanf("%d", &n);
    printf("%d\n", stepSum(n));
    return 0;
}
